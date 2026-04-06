from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from database import get_db
from models.models import CoursesTaken, Student, Courses, Faculty, AssignFaculty, Login
from core.dependencies import require_admin, get_current_user

router = APIRouter(prefix="/courses-taken", tags=["CoursesTaken"])


def _enrich(ct: CoursesTaken, db: Session):
    s      = db.query(Student).filter(Student.RegistrationNo == ct.StudentID).first()
    c      = db.query(Courses).filter(Courses.CourseID == ct.CourseID).first()
    asgn   = db.query(AssignFaculty).filter(AssignFaculty.AssignFacultyID == ct.AssignFacultyID).first()
    faculty= db.query(Faculty).filter(Faculty.FacultyID == asgn.FacultyID).first() if asgn else None
    return {
        "CourseTakenID": ct.CourseTakenID,
        "StudentID":     ct.StudentID,
        "StudentName":   s.Name        if s       else "",
        "CourseID":      ct.CourseID,
        "CourseName":    c.CourseName  if c       else "",
        "CourseType":    c.CourseType  if c       else "",
        "FacultyName":   faculty.Name  if faculty else "",
        "Semester":      ct.Semester,
        "Section":       ct.Section,
        "AcademicYear":  ct.AcademicYear,
    }


@router.get("")
def list_courses_taken(
    semester:   int = Query(None),
    section:    str = Query(None),
    student_id: str = Query(None),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    q = db.query(CoursesTaken)
    if semester:   q = q.filter(CoursesTaken.Semester == semester)
    if section:    q = q.filter(CoursesTaken.Section  == section)
    if student_id: q = q.filter(CoursesTaken.StudentID.ilike(f"%{student_id}%"))
    return [_enrich(ct, db) for ct in q.order_by(CoursesTaken.Semester, CoursesTaken.Section).all()]


@router.get("/student/{student_id}")
def get_student_courses(
    student_id: str,
    db: Session = Depends(get_db),
    current_user: Login = Depends(get_current_user),
):
    if current_user.UserType == "Student" and current_user.UserID != student_id:
        raise HTTPException(403, "Access denied")
    records = db.query(CoursesTaken).filter(CoursesTaken.StudentID == student_id).all()
    return [_enrich(r, db) for r in records]


@router.post("", status_code=201)
def add_course_to_student(
    student_id:       str,
    assign_faculty_id: int,
    course_id:        str,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    asgn = db.query(AssignFaculty).filter(AssignFaculty.AssignFacultyID == assign_faculty_id).first()
    if not asgn:
        raise HTTPException(404, "Assignment not found")

    existing = db.query(CoursesTaken).filter(
        CoursesTaken.StudentID == student_id,
        CoursesTaken.CourseID  == course_id,
    ).first()
    if existing:
        raise HTTPException(400, "Student already enrolled in this course")

    try:
        db.add(CoursesTaken(
            StudentID=student_id,
            AssignFacultyID=assign_faculty_id,
            CourseID=course_id,
            Semester=asgn.Semester,
            Section=asgn.Section,
            AcademicYear=asgn.AcademicYear,
        ))
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Enrollment failed and was rolled back. Reason: {exc}")

    return {"message": "Course added to student"}


@router.delete("/{course_taken_id}")
def delete_course_taken(
    course_taken_id: int,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    ct = db.query(CoursesTaken).filter(CoursesTaken.CourseTakenID == course_taken_id).first()
    if not ct:
        raise HTTPException(404, "Record not found")
    try:
        db.delete(ct)
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Deletion failed and was rolled back. Reason: {exc}")
    return {"message": "Deleted"}

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy.orm import Session
from database import get_db
from models.models import AssignFaculty, CoursesTaken, Student, Courses, Faculty
from schemas.schemas import AssignFacultyCreate, AssignFacultyUpdate
from core.dependencies import require_admin
import pandas as pd
import io

router = APIRouter(prefix="/assign-faculty", tags=["AssignFaculty"])


def _row_to_dict(a: AssignFaculty, db: Session):
    course  = db.query(Courses).filter(Courses.CourseID == a.CourseID).first()
    faculty = db.query(Faculty).filter(Faculty.FacultyID == a.FacultyID).first()
    return {
        "AssignFacultyID": a.AssignFacultyID,
        "CourseID":        a.CourseID,
        "CourseName":      course.CourseName  if course  else "",
        "CourseType":      course.CourseType  if course  else "",
        "FacultyID":       a.FacultyID,
        "FacultyName":     faculty.Name       if faculty else "",
        "Semester":        a.Semester,
        "Section":         a.Section,
        "AcademicYear":    a.AcademicYear,
        "CreatedOn":       str(a.CreatedOn)   if a.CreatedOn else None,
    }


# ── LIST ──────────────────────────────────────────────────────────────────────

@router.get("")
def list_assignments(
    semester:      int = Query(None),
    section:       str = Query(None),
    academic_year: str = Query(None),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    q = db.query(AssignFaculty)
    if semester:      q = q.filter(AssignFaculty.Semester     == semester)
    if section:       q = q.filter(AssignFaculty.Section      == section)
    if academic_year: q = q.filter(AssignFaculty.AcademicYear == academic_year)
    return [_row_to_dict(a, db) for a in q.order_by(AssignFaculty.Semester, AssignFaculty.Section).all()]


# ── CREATE — atomic: AssignFaculty row + all CoursesTaken rows together ───────

@router.post("", status_code=201)
def create_assignment(
    payload: AssignFacultyCreate,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    """
    Atomic:
      Step 1 — Insert AssignFaculty row
      Step 2 — (Core only) Insert CoursesTaken for every student in that sem/section
    Either both succeed or nothing is written.
    """
    course = db.query(Courses).filter(Courses.CourseID == payload.CourseID).first()
    if not course:
        raise HTTPException(404, "Course not found")

    dup = db.query(AssignFaculty).filter(
        AssignFaculty.CourseID     == payload.CourseID,
        AssignFaculty.Semester     == payload.Semester,
        AssignFaculty.Section      == payload.Section,
        AssignFaculty.AcademicYear == payload.AcademicYear,
    ).first()
    if dup:
        raise HTTPException(400, "This course is already assigned for this semester/section/year")

    try:
        # Step 1 — AssignFaculty row
        asgn = AssignFaculty(**payload.dict())
        db.add(asgn)
        db.flush()  # get AssignFacultyID before FK inserts below

        # Step 2 — auto-enroll all section students for Core courses
        if course.CourseType == "Core":
            students = db.query(Student).filter(
                Student.Semester == payload.Semester,
                Student.Section  == payload.Section,
            ).all()
            for s in students:
                already = db.query(CoursesTaken).filter(
                    CoursesTaken.StudentID == s.RegistrationNo,
                    CoursesTaken.CourseID  == payload.CourseID,
                ).first()
                if not already:
                    db.add(CoursesTaken(
                        StudentID=s.RegistrationNo,
                        AssignFacultyID=asgn.AssignFacultyID,
                        CourseID=payload.CourseID,
                        Semester=payload.Semester,
                        Section=payload.Section,
                        AcademicYear=payload.AcademicYear,
                    ))

        db.commit()

    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Assignment creation failed and was fully rolled back. Reason: {exc}")

    return {"message": "Assignment created", "AssignFacultyID": asgn.AssignFacultyID}


# ── ELECTIVE UPLOAD — each student row is its own savepoint ──────────────────

@router.post("/{assign_id}/elective-upload")
async def upload_elective_students(
    assign_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    """
    Each student enrollment is wrapped in its own savepoint.
    A bad row only rolls back that one student; others succeed.
    """
    asgn = db.query(AssignFaculty).filter(AssignFaculty.AssignFacultyID == assign_id).first()
    if not asgn:
        raise HTTPException(404, "Assignment not found")

    content = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(content)) if file.filename.endswith(".csv") \
             else pd.read_excel(io.BytesIO(content))
    except Exception as e:
        raise HTTPException(400, f"Could not parse file: {e}")

    if "RegistrationNo" not in df.columns:
        raise HTTPException(400, "File must have a 'RegistrationNo' column")

    added, not_found, already_enrolled, errors = [], [], [], []

    for reg in df["RegistrationNo"].astype(str).str.strip():
        student = db.query(Student).filter(Student.RegistrationNo == reg).first()
        if not student:
            not_found.append(reg)
            continue

        existing = db.query(CoursesTaken).filter(
            CoursesTaken.StudentID == reg,
            CoursesTaken.CourseID  == asgn.CourseID,
        ).first()
        if existing:
            already_enrolled.append(reg)
            continue

        try:
            with db.begin_nested():  # savepoint per student
                db.add(CoursesTaken(
                    StudentID=reg,
                    AssignFacultyID=assign_id,
                    CourseID=asgn.CourseID,
                    Semester=asgn.Semester,
                    Section="Z",
                    AcademicYear=asgn.AcademicYear,
                ))
            added.append(reg)
        except Exception as exc:
            errors.append({"reg_no": reg, "error": str(exc)})

    try:
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Final commit failed: {exc}")

    return {"added": len(added), "not_found": not_found, "already_enrolled": already_enrolled, "errors": errors}


# ── UPDATE — single field, still wrapped ─────────────────────────────────────

@router.put("/{assign_id}")
def update_assignment(
    assign_id: int,
    payload: AssignFacultyUpdate,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    asgn = db.query(AssignFaculty).filter(AssignFaculty.AssignFacultyID == assign_id).first()
    if not asgn:
        raise HTTPException(404, "Assignment not found")
    try:
        asgn.FacultyID = payload.FacultyID
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Update failed and was rolled back. Reason: {exc}")
    return {"message": "Faculty updated"}


# ── DELETE — atomic: CoursesTaken rows + AssignFaculty row together ───────────

@router.delete("/{assign_id}")
def delete_assignment(
    assign_id: int,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    """
    Atomic:
      Step 1 — Delete all CoursesTaken rows linked to this assignment
      Step 2 — Delete the AssignFaculty row
    Either both succeed or nothing is deleted.
    """
    asgn = db.query(AssignFaculty).filter(AssignFaculty.AssignFacultyID == assign_id).first()
    if not asgn:
        raise HTTPException(404, "Assignment not found")
    try:
        db.query(CoursesTaken).filter(CoursesTaken.AssignFacultyID == assign_id).delete()
        db.delete(asgn)
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Deletion failed and was fully rolled back. Reason: {exc}")
    return {"message": "Assignment and related CoursesTaken deleted"}

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, text
from database import get_db
from models.models import (
    Student, Faculty, Courses, AssignFaculty,
    CoursesTaken, Forms, StudentFeedback, CoursesCompleted, PassedOut
)
from core.dependencies import require_admin
from models.models import Login

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    _: Login = Depends(require_admin)
):
    """Main KPI cards for the admin dashboard."""

    total_students = db.query(func.count(Student.RegistrationNo)).scalar()
    total_faculty = db.query(func.count(Faculty.FacultyID)).scalar()
    total_courses = db.query(func.count(Courses.CourseID)).scalar()
    total_forms = db.query(func.count(Forms.FormID)).scalar()
    total_passed_out = db.query(func.count(PassedOut.RegistrationNo)).scalar()
    total_completed = db.query(func.count(CoursesCompleted.CompletedID)).scalar()
    total_feedback = db.query(func.count()).select_from(StudentFeedback).scalar()
    total_assignments = db.query(func.count(AssignFaculty.AssignFacultyID)).scalar()

    return {
        "total_students": total_students,
        "total_faculty": total_faculty,
        "total_courses": total_courses,
        "total_forms": total_forms,
        "total_passed_out": total_passed_out,
        "courses_completed": total_completed,
        "feedback_submitted": total_feedback,
        "course_assignments": total_assignments,
    }


@router.get("/students-by-semester")
def get_students_by_semester(
    db: Session = Depends(get_db),
    _: Login = Depends(require_admin)
):
    """Student count grouped by semester — for bar chart."""
    rows = (
        db.query(Student.Semester, func.count(Student.RegistrationNo).label("count"))
        .group_by(Student.Semester)
        .order_by(Student.Semester)
        .all()
    )
    return [{"semester": f"Sem {r.Semester}", "count": r.count} for r in rows]


@router.get("/students-by-section")
def get_students_by_section(
    db: Session = Depends(get_db),
    _: Login = Depends(require_admin)
):
    """Student count grouped by section — for pie chart."""
    rows = (
        db.query(Student.Section, func.count(Student.RegistrationNo).label("count"))
        .group_by(Student.Section)
        .order_by(Student.Section)
        .all()
    )
    return [{"section": r.Section, "count": r.count} for r in rows]


@router.get("/courses-by-type")
def get_courses_by_type(
    db: Session = Depends(get_db),
    _: Login = Depends(require_admin)
):
    """Core vs Elective count — for donut chart."""
    rows = (
        db.query(Courses.CourseType, func.count(Courses.CourseID).label("count"))
        .group_by(Courses.CourseType)
        .all()
    )
    return [{"type": r.CourseType, "count": r.count} for r in rows]


@router.get("/forms-by-period")
def get_forms_by_period(
    db: Session = Depends(get_db),
    _: Login = Depends(require_admin)
):
    """MID vs END feedback forms count."""
    rows = (
        db.query(Forms.FeedbackPeriod, func.count(Forms.FormID).label("count"))
        .group_by(Forms.FeedbackPeriod)
        .all()
    )
    return [{"period": r.FeedbackPeriod, "count": r.count} for r in rows]


@router.get("/faculty-by-department")
def get_faculty_by_department(
    db: Session = Depends(get_db),
    _: Login = Depends(require_admin)
):
    """Faculty headcount per department."""
    rows = (
        db.query(Faculty.Department, func.count(Faculty.FacultyID).label("count"))
        .group_by(Faculty.Department)
        .order_by(func.count(Faculty.FacultyID).desc())
        .limit(8)
        .all()
    )
    return [{"department": r.Department, "count": r.count} for r in rows]


@router.get("/recent-students")
def get_recent_students(
    db: Session = Depends(get_db),
    _: Login = Depends(require_admin)
):
    """5 most recently added students."""
    rows = (
        db.query(Student)
        .order_by(Student.CreatedOn.desc())
        .limit(5)
        .all()
    )
    return [
        {
            "reg_no": s.RegistrationNo,
            "name": s.Name,
            "semester": s.Semester,
            "section": s.Section,
            "academic_year": s.AcademicYear,
        }
        for s in rows
    ]


@router.get("/semester-section-matrix")
def get_semester_section_matrix(
    db: Session = Depends(get_db),
    _: Login = Depends(require_admin)
):
    """Student counts as a semester × section matrix."""
    rows = (
        db.query(
            Student.Semester,
            Student.Section,
            func.count(Student.RegistrationNo).label("count")
        )
        .group_by(Student.Semester, Student.Section)
        .order_by(Student.Semester, Student.Section)
        .all()
    )
    return [{"semester": r.Semester, "section": r.Section, "count": r.count} for r in rows]

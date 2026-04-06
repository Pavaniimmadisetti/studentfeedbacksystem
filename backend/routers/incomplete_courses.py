from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from database import get_db
from models.models import CoursesIncomplete
from core.dependencies import require_admin

router = APIRouter(prefix="/incomplete-courses", tags=["IncompleteCourses"])

SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8]


@router.get("")
def list_incomplete_courses(
    semester:   int = Query(None),
    section:    str = Query(None),
    search:     str = Query(None),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    q = db.query(CoursesIncomplete)
    if semester:
        q = q.filter(CoursesIncomplete.Semester == semester)
    if section:
        q = q.filter(CoursesIncomplete.Section == section)
    if search:
        q = q.filter(or_(
            CoursesIncomplete.StudentID.ilike(f"%{search}%"),
        ))
    records = q.order_by(
        CoursesIncomplete.Semester,
        CoursesIncomplete.Section,
        CoursesIncomplete.StudentID,
    ).all()
    return [
        {
            "IncompleteID": r.IncompleteID,
            "StudentID":    r.StudentID,
            "CourseName":   r.CourseName,
            "CourseID":     r.CourseID,
            "Semester":     r.Semester,
            "Section":      r.Section,
            "AcademicYear": r.AcademicYear,
            "Reason":       r.Reason,
            "CreatedOn":    str(r.CreatedOn) if r.CreatedOn else None,
        }
        for r in records
    ]
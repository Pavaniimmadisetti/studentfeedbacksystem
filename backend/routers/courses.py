from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from database import get_db
from models.models import Courses, CoursesTaken, CoursesCompleted, AssignFaculty
from schemas.schemas import CourseCreate, CourseUpdate
from core.dependencies import require_admin

router = APIRouter(prefix="/courses", tags=["Courses"])


@router.get("")
def list_courses(
    course_type: str = Query(None),
    search:      str = Query(None),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    q = db.query(Courses)
    if course_type: q = q.filter(Courses.CourseType == course_type)
    if search:
        q = q.filter(or_(
            Courses.CourseName.ilike(f"%{search}%"),
            Courses.CourseID.ilike(f"%{search}%"),
            Courses.ShortName.ilike(f"%{search}%"),
        ))
    return [
        {
            "CourseID":   c.CourseID,
            "CourseName": c.CourseName,
            "ShortName":  c.ShortName,
            "Credits":    c.Credits,
            "CourseType": c.CourseType,
            "CreatedOn":  str(c.CreatedOn) if c.CreatedOn else None,
        }
        for c in q.order_by(Courses.CourseType, Courses.CourseName).all()
    ]


@router.get("/{course_id}")
def get_course(course_id: str, db: Session = Depends(get_db), _=Depends(require_admin)):
    c = db.query(Courses).filter(Courses.CourseID == course_id).first()
    if not c:
        raise HTTPException(404, "Course not found")
    return {"CourseID": c.CourseID, "CourseName": c.CourseName, "ShortName": c.ShortName, "Credits": c.Credits, "CourseType": c.CourseType}


@router.post("", status_code=201)
def create_course(payload: CourseCreate, db: Session = Depends(get_db), _=Depends(require_admin)):
    if db.query(Courses).filter(Courses.CourseID == payload.CourseID).first():
        raise HTTPException(400, f"Course {payload.CourseID} already exists")
    try:
        db.add(Courses(**payload.dict()))
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Course creation failed and was rolled back. Reason: {exc}")
    return {"message": "Course created"}


@router.put("/{course_id}")
def update_course(course_id: str, payload: CourseUpdate, db: Session = Depends(get_db), _=Depends(require_admin)):
    c = db.query(Courses).filter(Courses.CourseID == course_id).first()
    if not c:
        raise HTTPException(404, "Course not found")
    try:
        for k, v in payload.dict(exclude_none=True).items():
            setattr(c, k, v)
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Course update failed and was rolled back. Reason: {exc}")
    return {"message": "Course updated"}


@router.delete("/{course_id}")
def delete_course(course_id: str, db: Session = Depends(get_db), _=Depends(require_admin)):
    c = db.query(Courses).filter(Courses.CourseID == course_id).first()
    if not c:
        raise HTTPException(404, "Course not found")

    # Guard checks — read-only, no transaction needed
    if db.query(CoursesTaken).filter(CoursesTaken.CourseID == course_id).first():
        raise HTTPException(400, "Course is in use in CoursesTaken. Cannot delete.")
    #if db.query(CoursesCompleted).filter(CoursesCompleted.CourseName == c.CourseName).first():
        #raise HTTPException(400, "Course has completed records. Cannot delete.")
    if db.query(AssignFaculty).filter(AssignFaculty.CourseID == course_id).first():
        raise HTTPException(400, "Course is assigned to faculty. Remove assignment first.")

    try:
        db.delete(c)
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Course deletion failed and was rolled back. Reason: {exc}")
    return {"message": "Course deleted"}

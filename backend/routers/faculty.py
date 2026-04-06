from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from database import get_db
from models.models import Faculty, AssignFaculty
from schemas.schemas import FacultyCreate, FacultyUpdate
from core.dependencies import require_admin

router = APIRouter(prefix="/faculty", tags=["Faculty"])


@router.get("")
def list_faculty(
    search: str = Query(None),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    q = db.query(Faculty)
    if search:
        q = q.filter(or_(
            Faculty.Name.ilike(f"%{search}%"),
            Faculty.FacultyID.ilike(f"%{search}%"),
            Faculty.Department.ilike(f"%{search}%"),
        ))
    return [
        {
            "FacultyID":   f.FacultyID,
            "Name":        f.Name,
            "Department":  f.Department,
            "Designation": f.Designation,
            "CreatedOn":   str(f.CreatedOn) if f.CreatedOn else None,
        }
        for f in q.order_by(Faculty.Name).all()
    ]


@router.get("/{faculty_id}")
def get_faculty(faculty_id: str, db: Session = Depends(get_db), _=Depends(require_admin)):
    f = db.query(Faculty).filter(Faculty.FacultyID == faculty_id).first()
    if not f:
        raise HTTPException(404, "Faculty not found")
    return {"FacultyID": f.FacultyID, "Name": f.Name, "Department": f.Department, "Designation": f.Designation}


@router.post("", status_code=201)
def create_faculty(payload: FacultyCreate, db: Session = Depends(get_db), _=Depends(require_admin)):
    if db.query(Faculty).filter(Faculty.FacultyID == payload.FacultyID).first():
        raise HTTPException(400, f"Faculty {payload.FacultyID} already exists")
    try:
        db.add(Faculty(**payload.dict()))
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Faculty creation failed and was rolled back. Reason: {exc}")
    return {"message": "Faculty created"}


@router.put("/{faculty_id}")
def update_faculty(faculty_id: str, payload: FacultyUpdate, db: Session = Depends(get_db), _=Depends(require_admin)):
    f = db.query(Faculty).filter(Faculty.FacultyID == faculty_id).first()
    if not f:
        raise HTTPException(404, "Faculty not found")
    try:
        for k, v in payload.dict(exclude_none=True).items():
            setattr(f, k, v)
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Faculty update failed and was rolled back. Reason: {exc}")
    return {"message": "Faculty updated"}


@router.delete("/{faculty_id}")
def delete_faculty(faculty_id: str, db: Session = Depends(get_db), _=Depends(require_admin)):
    f = db.query(Faculty).filter(Faculty.FacultyID == faculty_id).first()
    if not f:
        raise HTTPException(404, "Faculty not found")

    assignments = db.query(AssignFaculty).filter(AssignFaculty.FacultyID == faculty_id).all()
    if assignments:
        courses = [a.CourseID for a in assignments]
        raise HTTPException(400, f"Faculty is assigned to courses: {', '.join(courses)}. Reassign first.")

    try:
        db.delete(f)
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Faculty deletion failed and was rolled back. Reason: {exc}")
    return {"message": "Faculty deleted"}

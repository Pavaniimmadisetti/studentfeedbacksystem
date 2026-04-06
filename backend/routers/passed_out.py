from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, extract
from database import get_db
from models.models import PassedOut
from core.dependencies import require_admin

router = APIRouter(prefix="/passed-out", tags=["PassedOut"])


@router.get("")
def list_passed_out(
    search: str = Query(None),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    q = db.query(PassedOut)
    if search:
        q = q.filter(or_(
            PassedOut.RegistrationNo.ilike(f"%{search}%"),
            PassedOut.Name.ilike(f"%{search}%"),
        ))
    students = q.order_by(PassedOut.PassedOutDate.desc()).all()
    return [
        {
            "RegistrationNo": s.RegistrationNo,
            "Name":           s.Name,
            "PassedOutYear":  s.PassedOutDate.year if s.PassedOutDate else None,
        }
        for s in students
    ]
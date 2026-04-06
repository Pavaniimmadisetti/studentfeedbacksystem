from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from models.models import Login, Student, Faculty
from schemas.schemas import LoginRequest, TokenResponse, PasswordChangeRequest, AdminPasswordResetRequest
from core.security import verify_password, get_password_hash, create_access_token
from core.dependencies import get_current_user, require_admin

router = APIRouter(prefix="/auth", tags=["Auth"])


def _get_display_name(db: Session, user_id: str, user_type: str) -> str:
    if user_type == "Student":
        s = db.query(Student).filter(Student.RegistrationNo == user_id).first()
        return s.Name if s else user_id
    elif user_type == "Admin":
        f = db.query(Faculty).filter(Faculty.FacultyID == user_id).first()
        return f.Name if f else "Admin"
    return user_id


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(Login).filter(Login.UserID == payload.user_id).first()

    if not user or not verify_password(payload.password, user.Password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )

    token = create_access_token(data={
        "sub": user.UserID,
        "type": user.UserType
    })

    name = _get_display_name(db, user.UserID, user.UserType)

    return TokenResponse(
        access_token=token,
        user_type=user.UserType,
        user_id=user.UserID,
        name=name
    )


@router.post("/change-password")
def change_password(
    payload: PasswordChangeRequest,
    current_user: Login = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not verify_password(payload.current_password, current_user.Password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")

    current_user.Password = payload.new_password #get_password_hash(payload.new_password)
    db.commit()
    return {"message": "Password changed successfully"}


@router.post("/reset-password")
def reset_password(
    payload: AdminPasswordResetRequest,
    _: Login = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin resets a user's password back to default."""
    user = db.query(Login).filter(Login.UserID == payload.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Reset to plain default — will be verified as plain text on next login
    user.Password = "Bec@1234"
    db.commit()
    return {"message": f"Password for {payload.user_id} reset to default"}


@router.get("/me")
def get_me(current_user: Login = Depends(get_current_user), db: Session = Depends(get_db)):
    name = _get_display_name(db, current_user.UserID, current_user.UserType)
    return {
        "user_id": current_user.UserID,
        "user_type": current_user.UserType,
        "name": name
    }

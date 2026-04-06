from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
from models.models import Forms, StudentFeedback, AssignFaculty, Courses, Faculty, Student, CoursesTaken
from schemas.schemas import FormCreate, FormUpdate
from core.dependencies import require_admin, get_current_user
from models.models import Login
from datetime import date

router = APIRouter(prefix="/forms", tags=["Forms"])


def _enrich_form(f: Forms, db: Session):
    course         = db.query(Courses).filter(Courses.CourseID == f.CourseID).first()
    faculty        = db.query(Faculty).filter(Faculty.FacultyID == f.FacultyID).first()
    feedback_count = db.query(StudentFeedback).filter(StudentFeedback.FormID == f.FormID).count()
    return {
        "FormID":         f.FormID,
        "Title":          f.Title,
        "SubjectType":    f.SubjectType,
        "AcademicYear":   f.AcademicYear,
        "Semester":       f.Semester,
        "Section":        f.Section,
        "FeedbackPeriod": f.FeedbackPeriod,
        "AssignFacultyID":f.AssignFacultyID,
        "CourseID":       f.CourseID,
        "CourseName":     course.CourseName  if course  else "",
        "FacultyID":      f.FacultyID,
        "FacultyName":    faculty.Name       if faculty else "",
        "ActiveFrom":     str(f.ActiveFrom)  if f.ActiveFrom else None,
        "ActiveTo":       str(f.ActiveTo)    if f.ActiveTo   else None,
        "CreatedOn":      str(f.CreatedOn)   if f.CreatedOn  else None,
        "FeedbackCount":  feedback_count,
        "IsActive": (
            f.ActiveFrom is not None and f.ActiveTo is not None
            and f.ActiveFrom <= date.today() <= f.ActiveTo
        ),
    }


# ── LIST ──────────────────────────────────────────────────────────────────────

@router.get("")
def list_forms(
    semester: int = Query(None),
    section:  str = Query(None),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    q = db.query(Forms)
    if semester: q = q.filter(Forms.Semester == semester)
    if section:  q = q.filter(Forms.Section  == section)
    return [_enrich_form(f, db) for f in q.order_by(Forms.Semester, Forms.Section, Forms.CreatedOn.desc()).all()]


# ── ACTIVE FORMS FOR STUDENT ──────────────────────────────────────────────────

@router.get("/active/{student_id}")
def get_active_forms_for_student(
    student_id: str,
    db: Session = Depends(get_db),
    current_user: Login = Depends(get_current_user),
):
    if current_user.UserType == "Student" and current_user.UserID != student_id:
        raise HTTPException(403, "Access denied")

    student = db.query(Student).filter(Student.RegistrationNo == student_id).first()
    if not student:
        raise HTTPException(404, "Student not found")

    assign_ids = [
        ct.AssignFacultyID
        for ct in db.query(CoursesTaken).filter(CoursesTaken.StudentID == student_id).all()
    ]

    today = date.today()
    forms = db.query(Forms).filter(
        Forms.AssignFacultyID.in_(assign_ids),
        Forms.ActiveFrom <= today,
        Forms.ActiveTo   >= today,
    ).all()

    result = []
    for f in forms:
        submitted = db.query(StudentFeedback).filter(
            StudentFeedback.FormID    == f.FormID,
            StudentFeedback.StudentID == student_id,
        ).first()
        d = _enrich_form(f, db)
        d["Submitted"] = submitted is not None
        result.append(d)
    return result


# ── CREATE SINGLE — atomic ────────────────────────────────────────────────────

@router.post("", status_code=201)
def create_form(
    payload: FormCreate,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    dup = db.query(Forms).filter(
        Forms.Semester       == payload.Semester,
        Forms.Section        == payload.Section,
        Forms.CourseID       == payload.CourseID,
        Forms.FeedbackPeriod == payload.FeedbackPeriod,
        Forms.AcademicYear   == payload.AcademicYear,
    ).first()
    if dup:
        raise HTTPException(400, "Form already exists for this semester/section/course/period")

    try:
        db.add(Forms(**payload.dict()))
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Form creation failed and was rolled back. Reason: {exc}")

    return {"message": "Form created"}


# ── BULK CREATE — each form is its own savepoint ──────────────────────────────

@router.post("/bulk-create")
def bulk_create_forms(
    semester:        int,
    section:         str,
    academic_year:   str,
    feedback_period: str,
    active_from:     str = None,
    active_to:       str = None,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    """
    Creates one feedback form per assignment in the given semester/section/year.
    Each form insert is wrapped in its own savepoint.
    A failure on one form never affects the others.
    """
    assignments = db.query(AssignFaculty).filter(
        AssignFaculty.Semester     == semester,
        AssignFaculty.Section      == section,
        AssignFaculty.AcademicYear == academic_year,
    ).all()

    if not assignments:
        raise HTTPException(404, "No assignments found for this semester/section/year")

    created, skipped, errors = [], [], []

    for asgn in assignments:
        course = db.query(Courses).filter(Courses.CourseID == asgn.CourseID).first()

        dup = db.query(Forms).filter(
            Forms.Semester       == semester,
            Forms.Section        == section,
            Forms.CourseID       == asgn.CourseID,
            Forms.FeedbackPeriod == feedback_period,
            Forms.AcademicYear   == academic_year,
        ).first()
        if dup:
            skipped.append(asgn.CourseID)
            continue

        try:
            with db.begin_nested():  # savepoint per form
                db.add(Forms(
                    Title          = f"{course.CourseName if course else asgn.CourseID} - {feedback_period} Feedback",
                    SubjectType    = course.CourseType if course else "Core",
                    AcademicYear   = academic_year,
                    Semester       = semester,
                    Section        = section,
                    FeedbackPeriod = feedback_period,
                    AssignFacultyID= asgn.AssignFacultyID,
                    CourseID       = asgn.CourseID,
                    FacultyID      = asgn.FacultyID,
                    ActiveFrom     = active_from,
                    ActiveTo       = active_to,
                ))
            created.append(asgn.CourseID)
        except Exception as exc:
            errors.append({"course_id": asgn.CourseID, "error": str(exc)})

    try:
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Final commit failed: {exc}")

    return {"created": len(created), "skipped": skipped, "errors": errors}


# ── UPDATE DATES — atomic ─────────────────────────────────────────────────────

@router.put("/{form_id}")
def update_form(
    form_id: int,
    payload: FormUpdate,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    f = db.query(Forms).filter(Forms.FormID == form_id).first()
    if not f:
        raise HTTPException(404, "Form not found")
    try:
        if payload.ActiveFrom: f.ActiveFrom = payload.ActiveFrom
        if payload.ActiveTo:   f.ActiveTo   = payload.ActiveTo
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Update failed and was rolled back. Reason: {exc}")
    return {"message": "Form updated"}


# ── DELETE — atomic: StudentFeedback rows + Form row together ─────────────────

@router.delete("/{form_id}")
def delete_form(
    form_id: int,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    """
    Atomic:
      Step 1 — Delete all StudentFeedback rows for this form
      Step 2 — Delete the Form row
    Either both succeed or nothing is deleted.
    """
    f = db.query(Forms).filter(Forms.FormID == form_id).first()
    if not f:
        raise HTTPException(404, "Form not found")
    try:
        db.query(StudentFeedback).filter(StudentFeedback.FormID == form_id).delete()
        db.delete(f)
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Deletion failed and was fully rolled back. Reason: {exc}")
    return {"message": "Form and all feedback deleted"}

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from database import get_db
from models.models import Student, Login, CoursesTaken, AssignFaculty
from schemas.schemas import StudentCreate, StudentUpdate
from core.dependencies import require_admin
import pandas as pd
import io

router = APIRouter(prefix="/students", tags=["Students"])

DEFAULT_PASSWORD = "Bec@1234"


# ── Internal helpers (no commit — caller owns the transaction) ─────────────────

def _create_login(db: Session, user_id: str):
    """Add login row for the student. Caller must commit."""
    existing = db.query(Login).filter(Login.UserID == user_id).first()
    if not existing:
        db.add(Login(UserID=user_id, UserType="Student", Password=DEFAULT_PASSWORD))


def _assign_core_courses(db: Session, reg_no: str, semester: int, section: str, academic_year: int):
    """Enroll student in all core courses assigned to their semester+section. Caller must commit."""
    assignments = (
        db.query(AssignFaculty)
        .filter(
            AssignFaculty.Semester == semester,
            AssignFaculty.Section == section,
            #AssignFaculty.AcademicYear == str(academic_year),
        )
        .all()
    )
    for asgn in assignments:
        already = db.query(CoursesTaken).filter(
            CoursesTaken.StudentID == reg_no,
            CoursesTaken.CourseID == asgn.CourseID,
            CoursesTaken.Semester == semester,
        ).first()
        if not already:
            db.add(CoursesTaken(
                StudentID=reg_no,
                AssignFacultyID=asgn.AssignFacultyID,
                CourseID=asgn.CourseID,
                Semester=semester,
                Section=section,
                AcademicYear=asgn.AcademicYear,
            ))


def _parse_date(val: str) -> str:
    """Accept DD/MM/YYYY or YYYY-MM-DD and always return YYYY-MM-DD."""
    val = val.strip()
    # Already in correct format
    if len(val) == 10 and val[4] == "-":
        return val
    # DD/MM/YYYY format
    if len(val) == 10 and val[2] == "/":
        day, month, year = val.split("/")
        return f"{year}-{month}-{day}"
    # Try pandas fallback for any other format
    try:
        import pandas as pd
        return pd.to_datetime(val, dayfirst=True).strftime("%Y-%m-%d")
    except Exception:
        raise ValueError(f"Unrecognised date format: '{val}'. Use DD/MM/YYYY or YYYY-MM-DD")

# ── GET endpoints ─────────────────────────────────────────────────────────────

@router.get("")
def list_students(
    semester: int = Query(None),
    section: str = Query(None),
    search: str = Query(None),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    q = db.query(Student)
    if semester:
        q = q.filter(Student.Semester == semester)
    if section:
        q = q.filter(Student.Section == section)
    if search:
        q = q.filter(or_(
            Student.RegistrationNo.ilike(f"%{search}%"),
            Student.Name.ilike(f"%{search}%"),
        ))
    return [
        {
            "RegistrationNo": s.RegistrationNo,
            "Name": s.Name,
            "DateOfBirth": str(s.DateOfBirth),
            "AcademicYear": s.AcademicYear,
            "Semester": s.Semester,
            "Section": s.Section,
            "CreatedOn": str(s.CreatedOn) if s.CreatedOn else None,
        }
        for s in q.order_by(Student.Semester, Student.Section, Student.Name).all()
    ]


@router.get("/filters")
def get_filter_options(db: Session = Depends(get_db), _=Depends(require_admin)):
    semesters = [r[0] for r in db.query(Student.Semester).distinct().order_by(Student.Semester).all()]
    sections  = [r[0] for r in db.query(Student.Section).distinct().order_by(Student.Section).all()]
    return {"semesters": semesters, "sections": sections}


@router.get("/{reg_no}")
def get_student(reg_no: str, db: Session = Depends(get_db), _=Depends(require_admin)):
    s = db.query(Student).filter(Student.RegistrationNo == reg_no).first()
    if not s:
        raise HTTPException(404, "Student not found")
    return {
        "RegistrationNo": s.RegistrationNo,
        "Name": s.Name,
        "DateOfBirth": str(s.DateOfBirth),
        "AcademicYear": s.AcademicYear,
        "Semester": s.Semester,
        "Section": s.Section,
    }


# ── CREATE — fully atomic ─────────────────────────────────────────────────────

@router.post("", status_code=201)
def create_student(
    payload: StudentCreate,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    """
    Atomic creation:
      Step 1 — Insert Student row
      Step 2 — Insert Login row
      Step 3 — Insert CoursesTaken rows for all assigned core courses

    If ANY step fails the entire transaction is rolled back.
    Either all 3 succeed together or nothing is written to the DB.
    """
    # Pre-flight check (outside transaction — just a read)
    if db.query(Student).filter(Student.RegistrationNo == payload.RegistrationNo).first():
        raise HTTPException(400, f"Student {payload.RegistrationNo} already exists")

    try:
        # ── Step 1: Add Student ──────────────────────────────────────────────
        student = Student(
            RegistrationNo=payload.RegistrationNo,
            Name=payload.Name,
            DateOfBirth=payload.DateOfBirth,
            AcademicYear=payload.AcademicYear,
            Semester=payload.Semester,
            Section=payload.Section,
        )
        db.add(student)

        # ── Step 2: Add Login ────────────────────────────────────────────────
        _create_login(db, payload.RegistrationNo)

        # flush so FK constraints are satisfied before CoursesTaken inserts
        db.flush()

        # ── Step 3: Assign Core Courses ──────────────────────────────────────
        _assign_core_courses(
            db,
            payload.RegistrationNo,
            payload.Semester,
            payload.Section,
            payload.AcademicYear,
        )

        # ── Single commit — all 3 steps land together ────────────────────────
        db.commit()

    except Exception as exc:
        # Any error in any step → undo everything (Student, Login, CoursesTaken)
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Student creation failed and was fully rolled back. Reason: {str(exc)}",
        )

    return {"message": "Student created successfully", "RegistrationNo": payload.RegistrationNo}


# ── UPDATE ────────────────────────────────────────────────────────────────────

@router.put("/{reg_no}")
def update_student(
    reg_no: str,
    payload: StudentUpdate,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    s = db.query(Student).filter(Student.RegistrationNo == reg_no).first()
    if not s:
        raise HTTPException(404, "Student not found")

    semester_changed = payload.Semester is not None and payload.Semester != s.Semester
    section_changed  = payload.Section  is not None and payload.Section  != s.Section

    try:
        if payload.Name:         s.Name = payload.Name
        if payload.DateOfBirth:  s.DateOfBirth = payload.DateOfBirth
        if payload.AcademicYear: s.AcademicYear = payload.AcademicYear

        elective_warning = False
        if semester_changed or section_changed:
            # Remove old course enrollments
            db.query(CoursesTaken).filter(CoursesTaken.StudentID == reg_no).delete()

            if payload.Semester: s.Semester = payload.Semester
            if payload.Section:  s.Section  = payload.Section

            db.flush()

            # Re-assign core courses for new semester/section
            _assign_core_courses(db, reg_no, s.Semester, s.Section, s.AcademicYear)
            elective_warning = True

        db.commit()

    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Student update failed and was fully rolled back. Reason: {str(exc)}",
        )

    return {"message": "Student updated successfully", "elective_warning": elective_warning}


# ── DELETE ────────────────────────────────────────────────────────────────────

@router.delete("/{reg_no}")
def delete_student(
    reg_no: str,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    s = db.query(Student).filter(Student.RegistrationNo == reg_no).first()
    if not s:
        raise HTTPException(404, "Student not found")

    try:
        db.query(CoursesTaken).filter(CoursesTaken.StudentID == reg_no).delete()
        db.query(Login).filter(Login.UserID == reg_no).delete()
        db.delete(s)
        db.commit()

    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Student deletion failed and was fully rolled back. Reason: {str(exc)}",
        )

    return {"message": "Student deleted successfully"}


# ── BULK UPLOAD — each student is its own atomic unit ─────────────────────────

@router.post("/bulk-upload")
async def bulk_upload(
    file: UploadFile = File(...),
    academic_year: int = Query(...),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    """
    Each student in the file is processed in its own savepoint (nested transaction).

    - If a student's 3-step creation succeeds  → that savepoint is released (committed).
    - If any step for that student fails        → only that student's savepoint is rolled
                                                  back; all previously committed students
                                                  are unaffected.

    Result: partial success is safe — you'll always know exactly which students
    were created, skipped, or failed.
    """
    content = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(content)) if file.filename.endswith(".csv") else pd.read_excel(io.BytesIO(content))
    except Exception as e:
        raise HTTPException(400, f"Could not parse file: {e}")

    required = {"RegistrationNo", "Name", "DateOfBirth", "Semester", "Section"}
    if not required.issubset(set(df.columns)):
        raise HTTPException(400, f"Missing columns. Required: {required}")

    created, skipped, errors = [], [], []

    for _, row in df.iterrows():
        reg = str(row["RegistrationNo"]).strip()

        # Already exists → skip without touching DB
        if db.query(Student).filter(Student.RegistrationNo == reg).first():
            skipped.append(reg)
            continue

        # ── Each student gets its own savepoint ───────────────────────────────
        try:
            with db.begin_nested():          # ← SAVEPOINT for this student
                # Step 1: Student row
                db.add(Student(
                    RegistrationNo=reg,
                    Name=str(row["Name"]).strip(),
                    DateOfBirth=_parse_date(str(row["DateOfBirth"]).strip()),
                    AcademicYear=academic_year,
                    Semester=int(row["Semester"]),
                    Section=str(row["Section"]).strip(),
                ))

                # Step 2: Login row
                _create_login(db, reg)

                # flush so FK constraints pass before CoursesTaken
                db.flush()

                # Step 3: Course enrollments
                _assign_core_courses(
                    db, reg,
                    int(row["Semester"]),
                    str(row["Section"]).strip(),
                    academic_year,
                )
            # savepoint released (all 3 steps succeeded for this student)
            created.append(reg)

        except Exception as exc:
            # savepoint rolled back — this student is completely undone
            # other already-created students are NOT affected
            errors.append({"reg_no": reg, "error": str(exc)})

    # Commit all successfully created students in one final flush to disk
    try:
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(500, f"Final commit failed: {str(exc)}")

    return {
        "created": len(created),
        "skipped": skipped,
        "errors": errors,
        "created_ids": created,
    }

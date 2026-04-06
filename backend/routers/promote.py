from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
from models.models import (
    Student, CoursesTaken, CoursesCompleted, CoursesIncomplete,
    AssignFaculty, Courses, PassedOut, Login
)
from core.dependencies import require_admin
from datetime import date
from typing import List

router = APIRouter(prefix="/promote", tags=["Promote"])


# ── GET students available for promotion ──────────────────────────────────────

@router.get("/students")
def get_students_for_promotion(
    semester: int = Query(1),
    section:  str = Query("A"),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    students = db.query(Student).filter(
        Student.Semester == semester,
        Student.Section  == section,
    ).order_by(Student.Name).all()
    return [
        {
            "RegistrationNo": s.RegistrationNo,
            "Name":           s.Name,
            "Semester":       s.Semester,
            "Section":        s.Section,
            "AcademicYear":   s.AcademicYear,
        }
        for s in students
    ]


# ── EXECUTE PROMOTION ─────────────────────────────────────────────────────────

@router.post("/execute")
def execute_promotion(
    reg_nos:  List[str],
    semester: int = Query(...),
    section:  str = Query(...),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    """
    PROMOTED students (in reg_nos):
      1. Copy CoursesTaken → CoursesCompleted
      2. Delete CoursesTaken rows
      3. Sem 1-7 → increment semester
         Sem 8   → PassedOut + delete Login + delete Student

    NOT PROMOTED students (in batch but NOT in reg_nos):
      1. Copy CoursesTaken → CoursesIncomplete  (NOT CoursesCompleted)
      2. Delete CoursesTaken rows
      3. Student + Login records are KEPT intact

    ASSIGNMENT CLEANUP (after all students processed):
      For each AssignFaculty in this semester + section (Core) or Z (Elective):
        - Count remaining CoursesTaken rows referencing it
        - If 0 remaining → safe to delete AssignFaculty
          (Elective Section=Z only deleted when ALL sections have been cleared)
        - Forms and StudentFeedback are NEVER touched — kept for historical records
    """
    if not reg_nos:
        raise HTTPException(400, "No students selected")

    # All students in this semester+section batch
    all_in_batch = {
        s.RegistrationNo
        for s in db.query(Student).filter(
            Student.Semester == semester,
            Student.Section  == section,
        ).all()
    }

    not_promoted = all_in_batch - set(reg_nos)
    promoted, passed_out_list, failed = [], [], []

    # ── Helper: archive courses to the correct table then clear CoursesTaken ──
    def _archive(reg_no: str, completed: bool):
        """
        completed=True  → CoursesCompleted  (student passed/promoted)
        completed=False → CoursesIncomplete (student not promoted)
        """
        courses_taken = db.query(CoursesTaken).filter(
            CoursesTaken.StudentID == reg_no
        ).all()

        for ct in courses_taken:
            course = db.query(Courses).filter(
                Courses.CourseID == ct.CourseID
            ).first()
            course_name = course.CourseName if course else ct.CourseID
            course_id   = ct.CourseID

            if completed:
                db.add(CoursesCompleted(
                    StudentID    = reg_no,
                    CourseName   = course_name,
                    Semester     = ct.Semester,
                    Section      = ct.Section,
                    AcademicYear = ct.AcademicYear,
                ))
            else:
                db.add(CoursesIncomplete(
                    StudentID    = reg_no,
                    CourseName   = course_name,
                    CourseID     = course_id,
                    Semester     = ct.Semester,
                    Section      = ct.Section,
                    AcademicYear = ct.AcademicYear,
                    Reason       = "Not Promoted",
                ))

        # Delete all CoursesTaken rows for this student
        db.query(CoursesTaken).filter(
            CoursesTaken.StudentID == reg_no
        ).delete()

    # ── Step 1: Process NOT-promoted students ─────────────────────────────────
    for reg_no in not_promoted:
        try:
            with db.begin_nested():
                _archive(reg_no, completed=False)
        except Exception as exc:
            failed.append({
                "reg_no": reg_no,
                "error":  f"Incomplete archive failed: {exc}"
            })

    # ── Step 2: Process promoted / graduating students ────────────────────────
    for reg_no in reg_nos:
        student = db.query(Student).filter(
            Student.RegistrationNo == reg_no
        ).first()
        if not student:
            failed.append({"reg_no": reg_no, "error": "Student not found"})
            continue

        try:
            with db.begin_nested():
                # Archive to CoursesCompleted
                _archive(reg_no, completed=True)

                if student.Semester < 8:
                    # Promote to next semester
                    student.Semester += 1
                    promoted.append(reg_no)
                else:
                    # Graduate — move to PassedOut
                    db.add(PassedOut(
                        RegistrationNo = student.RegistrationNo,
                        Name           = student.Name,
                        PassedOutDate  = date.today(),
                    ))
                    db.query(Login).filter(Login.UserID == reg_no).delete()
                    db.delete(student)
                    passed_out_list.append(reg_no)

        except Exception as exc:
            failed.append({"reg_no": reg_no, "error": str(exc)})

    # ── Flush so CoursesTaken deletions are visible for the cleanup check ─────
    db.flush()

    # ── Step 3: Clean up AssignFaculty ────────────────────────────────────────
    #
    # Collect Core assignments (Section = this section) +
    #         Elective assignments (Section = "Z")
    # both for this semester.
    #
    # Elective (Section=Z) is shared across all sections of the same semester.
    # Only delete it when ALL sections have been promoted and
    # CoursesTaken count drops to 0.
    #
    assign_to_check = db.query(AssignFaculty).filter(
        AssignFaculty.Semester == semester,
        AssignFaculty.Section.in_([section, "Z"]),
    ).all()

    cleaned_assignments = []

    for asgn in assign_to_check:
        try:
            with db.begin_nested():
                # Count ALL remaining CoursesTaken rows referencing this assignment
                # (covers students from ALL sections for Elective courses)
                remaining = db.query(CoursesTaken).filter(
                    CoursesTaken.AssignFacultyID == asgn.AssignFacultyID
                ).count()

                if remaining > 0:
                    # Elective still has students from other sections enrolled
                    # OR some unexpected rows remain — do NOT delete
                    continue

                # Zero remaining → safe to delete
                db.delete(asgn)
                cleaned_assignments.append(asgn.AssignFacultyID)

        except Exception as exc:
            failed.append({
                "reg_no": f"AssignFaculty:{asgn.AssignFacultyID}",
                "error":  f"Assignment cleanup failed: {exc}",
            })

    # ── Final commit ──────────────────────────────────────────────────────────
    try:
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            500,
            f"Final commit failed — everything rolled back. Reason: {exc}"
        )

    return {
        "promoted":              len(promoted),
        "passed_out":            len(passed_out_list),
        "not_promoted_archived": len(not_promoted),
        "assignments_cleaned":   len(cleaned_assignments),
        "failed":                len(failed),
        "promoted_ids":          promoted,
        "passed_out_ids":        passed_out_list,
        "not_promoted_ids":      list(not_promoted),
        "failed_details":        failed,
    }
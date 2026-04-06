from pydantic import BaseModel
from typing import Optional
from datetime import datetime


# ── Auth ──────────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    user_id: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_type: str
    user_id: str
    name: Optional[str] = None

class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str

class AdminPasswordResetRequest(BaseModel):
    user_id: str


# ── Student ───────────────────────────────────────────────────────────────────

class StudentCreate(BaseModel):
    RegistrationNo: str
    Name: str
    DateOfBirth: str          # "YYYY-MM-DD"
    AcademicYear: int
    Semester: int
    Section: str

class StudentUpdate(BaseModel):
    Name: Optional[str] = None
    DateOfBirth: Optional[str] = None
    AcademicYear: Optional[int] = None
    Semester: Optional[int] = None
    Section: Optional[str] = None

class StudentOut(BaseModel):
    RegistrationNo: str
    Name: str
    DateOfBirth: str
    AcademicYear: int
    Semester: int
    Section: str
    CreatedOn: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── Faculty ───────────────────────────────────────────────────────────────────

class FacultyCreate(BaseModel):
    FacultyID: str
    Name: str
    Department: str
    Designation: Optional[str] = None

class FacultyUpdate(BaseModel):
    Name: Optional[str] = None
    Department: Optional[str] = None
    Designation: Optional[str] = None

class FacultyOut(BaseModel):
    FacultyID: str
    Name: str
    Department: str
    Designation: Optional[str] = None
    CreatedOn: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── Courses ───────────────────────────────────────────────────────────────────

class CourseCreate(BaseModel):
    CourseID: str
    CourseName: str
    ShortName: str
    Credits: int
    CourseType: str  # "Core" | "Elective"

class CourseUpdate(BaseModel):
    CourseName: Optional[str] = None
    ShortName: Optional[str] = None
    Credits: Optional[int] = None
    CourseType: Optional[str] = None

class CourseOut(BaseModel):
    CourseID: str
    CourseName: str
    ShortName: str
    Credits: int
    CourseType: str
    CreatedOn: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── AssignFaculty ─────────────────────────────────────────────────────────────

class AssignFacultyCreate(BaseModel):
    CourseID: str
    FacultyID: str
    Semester: int
    Section: str
    AcademicYear: str

class AssignFacultyUpdate(BaseModel):
    FacultyID: str

class AssignFacultyOut(BaseModel):
    AssignFacultyID: int
    CourseID: str
    FacultyID: str
    Semester: int
    Section: str
    AcademicYear: str
    CreatedOn: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── Forms ─────────────────────────────────────────────────────────────────────

class FormCreate(BaseModel):
    Title: str
    SubjectType: str
    AcademicYear: str
    Semester: int
    Section: str
    FeedbackPeriod: str
    AssignFacultyID: int
    CourseID: str
    FacultyID: str
    ActiveFrom: Optional[str] = None
    ActiveTo: Optional[str] = None

class FormUpdate(BaseModel):
    ActiveFrom: Optional[str] = None
    ActiveTo: Optional[str] = None

class FormOut(BaseModel):
    FormID: int
    Title: str
    SubjectType: str
    AcademicYear: str
    Semester: int
    Section: str
    FeedbackPeriod: str
    AssignFacultyID: int
    CourseID: str
    FacultyID: str
    ActiveFrom: Optional[str] = None
    ActiveTo: Optional[str] = None
    CreatedOn: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── StudentFeedback ───────────────────────────────────────────────────────────

class FeedbackSubmit(BaseModel):
    FormID: int
    StudentID: str
    CourseID: str
    FacultyID: str
    Question1: Optional[int] = None
    Question2: Optional[int] = None
    Question3: Optional[int] = None
    Question4: Optional[int] = None
    Question5: Optional[int] = None
    Question6: Optional[int] = None
    Question7: Optional[int] = None
    Question8: Optional[int] = None
    Question9: Optional[int] = None
    Question10: Optional[int] = None
    Question11: Optional[str] = None
    Question12: Optional[str] = None
    Question13: Optional[str] = None
    Question14: Optional[int] = None
    Question15: Optional[int] = None
    Question16: Optional[int] = None
    Question17: Optional[int] = None
    Question18: Optional[int] = None
    Question19: Optional[int] = None
    Question20: Optional[int] = None
    Question21: Optional[int] = None
    Question22: Optional[int] = None
    Question23: Optional[int] = None
    Question24: Optional[int] = None
    Question25: Optional[int] = None
    Question26: Optional[int] = None
    Question27: Optional[int] = None
    Question28: Optional[int] = None
    Question29: Optional[int] = None
    Question30: Optional[int] = None
    Question31: Optional[int] = None
    Question32: Optional[str] = None
    Question33: Optional[str] = None
    Question34: Optional[str] = None

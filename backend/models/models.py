from sqlalchemy import (
    Column, String, Integer, Date, DateTime, Enum, Text,
    ForeignKey, SmallInteger, TIMESTAMP, UniqueConstraint, CheckConstraint
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


class Student(Base):
    __tablename__ = "Student"

    RegistrationNo = Column(String(20), primary_key=True)
    Name = Column(String(100), nullable=False)
    DateOfBirth = Column(Date, nullable=False)
    AcademicYear = Column(Integer, nullable=False)
    Semester = Column(Integer, nullable=False)
    Section = Column(String(10), nullable=False)
    CreatedOn = Column(DateTime, server_default=func.now())
    ModifiedOn = Column(DateTime, server_default=func.now(), onupdate=func.now())

    courses_taken = relationship("CoursesTaken", back_populates="student")


class PassedOut(Base):
    __tablename__ = "PassedOut"

    RegistrationNo = Column(String(20), primary_key=True)
    Name = Column(String(100), nullable=False)
    PassedOutDate = Column(Date, nullable=False)


class Login(Base):
    __tablename__ = "Login"

    LoginID = Column(Integer, primary_key=True, autoincrement=True)
    UserID = Column(String(20), nullable=False, unique=True)
    UserType = Column(Enum("Student", "Admin"), nullable=False)
    Password = Column(String(255), nullable=False, default="Bec@1234")
    CreatedOn = Column(DateTime, server_default=func.now())
    ModifiedOn = Column(DateTime, server_default=func.now(), onupdate=func.now())


class Faculty(Base):
    __tablename__ = "Faculty"

    FacultyID = Column(String(20), primary_key=True)
    Name = Column(String(100), nullable=False)
    Department = Column(String(100), nullable=False)
    Designation = Column(String(100))
    CreatedOn = Column(DateTime, server_default=func.now())
    ModifiedOn = Column(DateTime, server_default=func.now(), onupdate=func.now())

    assignments = relationship("AssignFaculty", back_populates="faculty")


class Courses(Base):
    __tablename__ = "Courses"

    CourseID = Column(String(20), primary_key=True)
    CourseName = Column(String(150), nullable=False)
    ShortName = Column(String(20), nullable=False)
    Credits = Column(Integer, nullable=False)
    CourseType = Column(Enum("Core", "Elective"), nullable=False)
    CreatedOn = Column(DateTime, server_default=func.now())
    ModifiedOn = Column(DateTime, server_default=func.now(), onupdate=func.now())


class AssignFaculty(Base):
    __tablename__ = "AssignFaculty"

    AssignFacultyID = Column(Integer, primary_key=True, autoincrement=True)
    CourseID = Column(String(20), ForeignKey("Courses.CourseID"), nullable=False)
    FacultyID = Column(String(20), ForeignKey("Faculty.FacultyID"), nullable=False)
    Semester = Column(Integer, nullable=False)
    Section = Column(String(10), nullable=False, default="Z")
    AcademicYear = Column(String(10), nullable=False)
    CreatedOn = Column(DateTime, server_default=func.now())

    faculty = relationship("Faculty", back_populates="assignments")
    course = relationship("Courses")
    courses_taken = relationship("CoursesTaken", back_populates="assign_faculty")


class CoursesTaken(Base):
    __tablename__ = "CoursesTaken"

    CourseTakenID = Column(Integer, primary_key=True, autoincrement=True)
    StudentID = Column(String(20), ForeignKey("Student.RegistrationNo"), nullable=False)
    AssignFacultyID = Column(Integer, ForeignKey("AssignFaculty.AssignFacultyID"), nullable=False)
    CourseID = Column(String(20), ForeignKey("Courses.CourseID"), nullable=False)
    Semester = Column(Integer, nullable=False)
    Section = Column(String(10), nullable=False)
    AcademicYear = Column(String(10), nullable=False)
    CreatedOn = Column(DateTime, server_default=func.now())

    student = relationship("Student", back_populates="courses_taken")
    assign_faculty = relationship("AssignFaculty", back_populates="courses_taken")
    course = relationship("Courses")


class CoursesCompleted(Base):
    __tablename__ = "CoursesCompleted"

    CompletedID = Column(Integer, primary_key=True, autoincrement=True)
    StudentID = Column(String(20), nullable=False)
    CourseName = Column(String(100), nullable=False)
    Semester = Column(Integer, nullable=False)
    Section = Column(String(10), nullable=False)
    AcademicYear = Column(String(10), nullable=False)
    CompletedOn = Column(DateTime, server_default=func.now())


class CoursesIncomplete(Base):
    __tablename__ = "CoursesIncomplete"

    IncompleteID = Column(Integer, primary_key=True, autoincrement=True)
    StudentID    = Column(String(20),  nullable=False)
    CourseName   = Column(String(100), nullable=False)
    CourseID     = Column(String(20),  nullable=False)
    Semester     = Column(Integer,     nullable=False)
    Section      = Column(String(10),  nullable=False)
    AcademicYear = Column(String(10),  nullable=False)
    Reason       = Column(String(255), default="Not Promoted")
    CreatedOn    = Column(DateTime,    server_default=func.now())



class Forms(Base):
    __tablename__ = "Forms"

    FormID = Column(Integer, primary_key=True, autoincrement=True)
    Title = Column(String(200), nullable=False)
    SubjectType = Column(Enum("Core", "Elective"), nullable=False)
    AcademicYear = Column(String(10), nullable=False)
    Semester = Column(Integer, nullable=False)
    Section = Column(String(10), nullable=False, default="Z")
    FeedbackPeriod = Column(Enum("MID", "END"), nullable=False)
    AssignFacultyID = Column(Integer, nullable=False)
    CourseID = Column(String(20), nullable=False)
    FacultyID = Column(String(20), nullable=False)
    ActiveFrom = Column(Date)
    ActiveTo = Column(Date)
    CreatedOn = Column(DateTime, server_default=func.now())

    feedbacks = relationship("StudentFeedback", back_populates="form")


class StudentFeedback(Base):
    __tablename__ = "StudentFeedback"

    FormID = Column(Integer, ForeignKey("Forms.FormID"), primary_key=True)
    StudentID = Column(String(20), primary_key=True)
    CourseID = Column(String(20), nullable=False)
    FacultyID = Column(String(20), nullable=False)

    Question1 = Column(SmallInteger)
    Question2 = Column(SmallInteger)
    Question3 = Column(SmallInteger)
    Question4 = Column(SmallInteger)
    Question5 = Column(SmallInteger)
    Question6 = Column(SmallInteger)
    Question7 = Column(SmallInteger)
    Question8 = Column(SmallInteger)
    Question9 = Column(SmallInteger)
    Question10 = Column(SmallInteger)
    Question11 = Column(String(500))
    Question12 = Column(String(500))
    Question13 = Column(String(500))
    Question14 = Column(SmallInteger)
    Question15 = Column(SmallInteger)
    Question16 = Column(SmallInteger)
    Question17 = Column(SmallInteger)
    Question18 = Column(SmallInteger)
    Question19 = Column(SmallInteger)
    Question20 = Column(SmallInteger)
    Question21 = Column(SmallInteger)
    Question22 = Column(SmallInteger)
    Question23 = Column(SmallInteger)
    Question24 = Column(SmallInteger)
    Question25 = Column(SmallInteger)
    Question26 = Column(SmallInteger)
    Question27 = Column(SmallInteger)
    Question28 = Column(SmallInteger)
    Question29 = Column(SmallInteger)
    Question30 = Column(SmallInteger)
    Question31 = Column(SmallInteger)
    Question32 = Column(String(500))
    Question33 = Column(String(500))
    Question34 = Column(String(500))

    SubmittedAt = Column(DateTime, server_default=func.now())

    form = relationship("Forms", back_populates="feedbacks")

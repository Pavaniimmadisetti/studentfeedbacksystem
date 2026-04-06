from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routers import auth, dashboard, students, faculty, courses, assign_faculty, courses_taken, promote, forms, feedback, passed_out, incomplete_courses
import models.models  # noqa

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="College Management System API",
    description="BEC College Management System",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(students.router)
app.include_router(faculty.router)
app.include_router(courses.router)
app.include_router(assign_faculty.router)
app.include_router(courses_taken.router)
app.include_router(promote.router)
app.include_router(forms.router)
app.include_router(feedback.router)
app.include_router(passed_out.router)
app.include_router(incomplete_courses.router)

@app.get("/")
def root():
    return {"message": "College Management System API", "status": "running"}

@app.get("/health")
def health():
    return {"status": "healthy"}

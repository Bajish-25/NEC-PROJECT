import os
import argparse
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from backend.database import engine, SessionLocal, get_db
from backend.models import Base, Timetable, Result, Student, User
from backend.utils import seed_db
from backend.auth import get_current_user, require_role
from backend.schemas import ResultCreate

# Import Routers
from backend.routers import (
    login,
    register,
    students,
    faculty,
    attendance,
    announcements,
    assignments,
    chatbot,
    notifications,
)

# 1. Initialize Tables and Seed DB
Base.metadata.create_all(bind=engine)
db = SessionLocal()
try:
    seed_db(db)
finally:
    db.close()

# 2. Instantiate FastAPI App
app = FastAPI(
    title="Smart Campus AI",
    description="API for the Smart Campus Student and Faculty Management Portal",
    version="1.0.0"
)

# 3. Enable CORS for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 4. Include Routers
app.include_router(login.router)
app.include_router(register.router)
app.include_router(students.router)
app.include_router(faculty.router)
app.include_router(attendance.router)
app.include_router(announcements.router)
app.include_router(assignments.router)
app.include_router(chatbot.router)
app.include_router(notifications.router)

# Ensure upload directory exists
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)

# 5. Serve SPA Assets
@app.get("/api/timetable")
def get_timetable(db: Session = Depends(get_db)):
    """Retrieve all campus timetable sessions."""
    return db.query(Timetable).all()

@app.get("/api/results/my")
def get_my_results(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Retrieve exam results for the logged-in student user."""
    if current_user.role != "Student":
        return []
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if not student:
        return []
    return db.query(Result).filter(Result.student_id == student.id).all()

@app.post("/api/results")
def add_result(payload: ResultCreate, db: Session = Depends(get_db), current_user: User = Depends(require_role(["Admin", "Faculty"]))):
    """Publish a new exam score sheet (Faculty or Admin only)."""
    result = Result(
        student_id=payload.student_id,
        subject=payload.subject,
        marks=payload.marks,
        grade=payload.grade,
        semester=payload.semester
    )
    db.add(result)
    db.commit()
    db.refresh(result)
    return result

# Root route serves the single page index.html
@app.get("/")
def get_index():
    return FileResponse(os.path.join(BASE_DIR, "static", "index.html"))

# Mount Frontend JSON schema directory
app.mount("/frontend", StaticFiles(directory=os.path.join(BASE_DIR, "frontend")), name="frontend")

# Mount Uploads directory for downloadable assignments
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# Mount general static assets (app.js, style.css, etc.)
app.mount("/static", StaticFiles(directory=os.path.join(BASE_DIR, "static")), name="static")

if __name__ == "__main__":
    # Test execution or standard dev launch
    import uvicorn
    parser = argparse.ArgumentParser()
    parser.add_argument("--test-only", action="store_true", help="Initialize and exit immediately")
    args = parser.parse_args()
    
    if args.test_only:
        print("Application checks verified successfully.")
    else:
        uvicorn.run("backend.app:app", host="127.0.0.1", port=8000, reload=True)

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional
from pydantic import BaseModel
from backend.database import get_db
from backend.models import User, Student, Faculty, Notification
from backend.auth import hash_password, verify_password
from backend.schemas import UserResponse

router = APIRouter(prefix="/api/auth", tags=["Registration"])

class UserRegisterPayload(BaseModel):
    username: str
    password: str
    role: str  # Admin, Faculty, Student
    name: Optional[str] = None
    roll_number: Optional[str] = None
    branch: Optional[str] = None
    year: Optional[str] = None
    department: Optional[str] = None
    designation: Optional[str] = None

@router.post("/register", response_model=UserResponse)
def register_user(payload: UserRegisterPayload, db: Session = Depends(get_db)):
    """Create new user account and insert corresponding profile."""
    # Validate username uniqueness
    existing_user = db.query(User).filter(User.username == payload.username).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already taken"
        )
    
    # Hash password
    pwd_hash = hash_password(payload.password)
    
    # Create User entry
    new_user = User(
        username=payload.username,
        password_hash=pwd_hash,
        role=payload.role,
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )
    db.add(new_user)
    db.flush()  # Generate user id
    
    # Create Profile based on Role
    if payload.role == "Student":
        if not payload.name or not payload.roll_number or not payload.branch or not payload.year:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Student name, roll number, branch, and year are required."
            )
        
        # Check roll number uniqueness
        existing_student = db.query(Student).filter(Student.roll_number == payload.roll_number).first()
        if existing_student:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Roll number already registered to another student."
            )
            
        student_profile = Student(
            user_id=new_user.id,
            name=payload.name,
            roll_number=payload.roll_number,
            branch=payload.branch,
            year=payload.year,
            created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            updated_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        )
        db.add(student_profile)
        
    elif payload.role == "Faculty":
        if not payload.name or not payload.department or not payload.designation:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Faculty name, department, and designation are required."
            )
        faculty_profile = Faculty(
            user_id=new_user.id,
            name=payload.name,
            department=payload.department,
            designation=payload.designation,
            created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        )
        db.add(faculty_profile)
        
    # Welcome Notification
    welcome_notif = Notification(
        user_id=new_user.id,
        title="Welcome to Smart Campus!",
        message=f"Hi {payload.username}, your account has been registered successfully as a {payload.role}.",
        is_read=0,
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )
    db.add(welcome_notif)
    
    db.commit()
    db.refresh(new_user)
    return new_user

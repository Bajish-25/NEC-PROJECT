from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List
from backend.database import get_db
from backend.models import Student, User, Notification
from backend.auth import get_current_user, require_role
from backend.schemas import StudentResponse, StudentCreate, StudentUpdate

router = APIRouter(prefix="/api/students", tags=["Students"])

@router.get("", response_model=List[StudentResponse])
def get_students(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Retrieve all student profiles (Any authenticated user)."""
    return db.query(Student).all()

@router.get("/count")
def get_student_count(db: Session = Depends(get_db)):
    """Get the total count of registered students."""
    count = db.query(Student).count()
    return {"count": count}

@router.get("/me", response_model=StudentResponse)
def get_my_profile(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get current logged-in student's profile."""
    if current_user.role != "Student":
        raise HTTPException(status_code=400, detail="User is not a student")
    
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
    return student

@router.get("/{roll_number}", response_model=StudentResponse)
def get_student_by_roll(roll_number: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get details of a student by roll number."""
    student = db.query(Student).filter(Student.roll_number == roll_number).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.post("", response_model=StudentResponse, status_code=status.HTTP_201_CREATED)
def create_student(payload: StudentCreate, db: Session = Depends(get_db), current_user: User = Depends(require_role(["Admin"]))):
    """Admin-only endpoint to create a student profile under a placeholder user."""
    # Check duplicate roll number
    existing = db.query(Student).filter(Student.roll_number == payload.roll_number).first()
    if existing:
        raise HTTPException(status_code=400, detail="Student roll number already exists.")
    
    # Check if a default user account for this student is needed
    # Username is set to roll_number and password to roll_number by default
    from backend.auth import hash_password
    username = payload.roll_number
    pwd_hash = hash_password(payload.roll_number)
    
    user = User(
        username=username,
        password_hash=pwd_hash,
        role="Student",
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )
    db.add(user)
    db.flush()
    
    new_student = Student(
        user_id=user.id,
        name=payload.name,
        roll_number=payload.roll_number,
        branch=payload.branch,
        year=payload.year,
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        updated_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )
    db.add(new_student)
    db.commit()
    db.refresh(new_student)
    return new_student

@router.put("/{roll_number}", response_model=StudentResponse)
def update_student(roll_number: str, payload: StudentUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Update student profile. Admins can update any; students can only update their own."""
    student = db.query(Student).filter(Student.roll_number == roll_number).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
        
    if current_user.role != "Admin" and student.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access Denied.")
        
    if payload.name:
        student.name = payload.name
    if payload.branch:
        student.branch = payload.branch
    if payload.year:
        student.year = payload.year
        
    student.updated_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    # Notify student
    update_notif = Notification(
        user_id=student.user_id,
        title="Profile Updated",
        message="Your academic profile details have been updated successfully.",
        is_read=0,
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )
    db.add(update_notif)
    
    db.commit()
    db.refresh(student)
    return student

@router.delete("/{roll_number}")
def delete_student(roll_number: str, db: Session = Depends(get_db), current_user: User = Depends(require_role(["Admin"]))):
    """Admin-only endpoint to delete a student and their user account."""
    student = db.query(Student).filter(Student.roll_number == roll_number).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
        
    user = db.query(User).filter(User.id == student.user_id).first()
    db.delete(student)
    if user:
        db.delete(user)
    db.commit()
    return {"detail": f"Student '{roll_number}' and associated user deleted."}

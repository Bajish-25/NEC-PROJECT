from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List
from backend.database import get_db
from backend.models import Faculty, User
from backend.auth import get_current_user, require_role
from backend.schemas import FacultyResponse, FacultyCreate

router = APIRouter(prefix="/api/faculty", tags=["Faculty"])

@router.get("", response_model=List[FacultyResponse])
def get_all_faculty(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Retrieve all faculty profiles."""
    return db.query(Faculty).all()

@router.post("", response_model=FacultyResponse, status_code=status.HTTP_201_CREATED)
def create_faculty(payload: FacultyCreate, db: Session = Depends(get_db), current_user: User = Depends(require_role(["Admin"]))):
    """Admin-only endpoint to register a new faculty member with an auto-created account."""
    # Create default user account
    from backend.auth import hash_password
    # Generate username based on lowercased first word + designation
    username = payload.name.split(" ")[0].lower() + "_faculty"
    pwd_hash = hash_password(username)
    
    user = User(
        username=username,
        password_hash=pwd_hash,
        role="Faculty",
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )
    db.add(user)
    db.flush()
    
    new_faculty = Faculty(
        user_id=user.id,
        name=payload.name,
        department=payload.department,
        designation=payload.designation,
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )
    db.add(new_faculty)
    db.commit()
    db.refresh(new_faculty)
    return new_faculty

@router.delete("/{faculty_id}")
def delete_faculty(faculty_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_role(["Admin"]))):
    """Admin-only endpoint to remove faculty records."""
    faculty = db.query(Faculty).filter(Faculty.id == faculty_id).first()
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty profile not found")
        
    user = db.query(User).filter(User.id == faculty.user_id).first()
    db.delete(faculty)
    if user:
        db.delete(user)
    db.commit()
    return {"detail": "Faculty member profile deleted."}

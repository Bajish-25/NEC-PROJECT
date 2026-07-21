from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict
from backend.database import get_db
from backend.models import Attendance, Student, User
from backend.auth import get_current_user, require_role
from backend.schemas import AttendanceResponse, AttendanceCreate

router = APIRouter(prefix="/api/attendance", tags=["Attendance"])

@router.post("", response_model=List[AttendanceResponse])
def mark_attendance(
    payload: List[AttendanceCreate], 
    db: Session = Depends(get_db), 
    current_user: User = Depends(require_role(["Admin", "Faculty"]))
):
    """Mark student attendance (Faculty or Admin only)."""
    attendance_records = []
    for item in payload:
        # Check student exists
        student = db.query(Student).filter(Student.id == item.student_id).first()
        if not student:
            raise HTTPException(status_code=400, detail=f"Student ID {item.student_id} not found.")
            
        record = Attendance(
            student_id=item.student_id,
            date=item.date,
            status=item.status,
            subject=item.subject,
            marked_by_id=current_user.id
        )
        db.add(record)
        attendance_records.append(record)
        
    db.commit()
    # Refresh records
    for r in attendance_records:
        db.refresh(r)
    return attendance_records

@router.get("/my", response_model=List[AttendanceResponse])
def get_my_attendance(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Fetch attendance records for the logged-in student user."""
    if current_user.role != "Student":
        raise HTTPException(status_code=400, detail="Only Student accounts can call this endpoint.")
        
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")
        
    return db.query(Attendance).filter(Attendance.student_id == student.id).all()

@router.get("/summary")
def get_attendance_summary(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get summarized statistics for students (percentage of classes attended)."""
    if current_user.role == "Student":
        student = db.query(Student).filter(Student.user_id == current_user.id).first()
        if not student:
            return {"total_classes": 0, "attended": 0, "percentage": 0.0}
            
        total = db.query(Attendance).filter(Attendance.student_id == student.id).count()
        attended = db.query(Attendance).filter(Attendance.student_id == student.id, Attendance.status == "Present").count()
        percentage = (attended / total * 100.0) if total > 0 else 100.0
        return {
            "total_classes": total,
            "attended": attended,
            "percentage": round(percentage, 1)
        }
    else:
        # Administrative general summary
        total = db.query(Attendance).count()
        attended = db.query(Attendance).filter(Attendance.status == "Present").count()
        percentage = (attended / total * 100.0) if total > 0 else 100.0
        return {
            "total_classes": total,
            "attended": attended,
            "percentage": round(percentage, 1)
        }

@router.get("/student/{student_id}", response_model=List[AttendanceResponse])
def get_student_attendance(student_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_role(["Admin", "Faculty"]))):
    """Retrieve detailed attendance logs for a student profile (Faculty or Admin only)."""
    return db.query(Attendance).filter(Attendance.student_id == student_id).all()

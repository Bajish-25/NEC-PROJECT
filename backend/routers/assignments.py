import os
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List, Optional
from backend.database import get_db
from backend.models import Assignment, Submission, Student, User, Notification
from backend.auth import get_current_user, require_role
from backend.schemas import AssignmentResponse, AssignmentCreate, SubmissionResponse, GradeSubmission

router = APIRouter(prefix="/api/assignments", tags=["Assignments"])

# Directory configuration for saving uploads
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "uploads")
if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)

@router.get("", response_model=List[AssignmentResponse])
def get_assignments(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get all assignments."""
    return db.query(Assignment).all()

@router.post("", response_model=AssignmentResponse, status_code=status.HTTP_201_CREATED)
def create_assignment(
    payload: AssignmentCreate, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(require_role(["Admin", "Faculty"]))
):
    """Publish an assignment (Faculty or Admin only). Alerts students with notifications."""
    new_assign = Assignment(
        title=payload.title,
        description=payload.description,
        due_date=payload.due_date,
        subject=payload.subject,
        created_by_id=current_user.id,
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )
    db.add(new_assign)
    db.flush()
    
    # Send assignment notifications to students
    students = db.query(Student).all()
    for s in students:
        notif = Notification(
            user_id=s.user_id,
            title=f"New Assignment: {payload.title}",
            message=f"Subject: {payload.subject}. Due: {payload.due_date}.",
            is_read=0,
            created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        )
        db.add(notif)
        
    db.commit()
    db.refresh(new_assign)
    return new_assign

@router.post("/{assignment_id}/submit", response_model=SubmissionResponse)
def submit_assignment(
    assignment_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Submit a file for an assignment (Students only). Files are saved to uploads/."""
    if current_user.role != "Student":
        raise HTTPException(status_code=400, detail="Only Student accounts can submit assignments.")
        
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")
        
    # Check if assignment exists
    assign = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assign:
        raise HTTPException(status_code=404, detail="Assignment not found.")
        
    # Save the file locally
    # Format: assignment_<id>_roll_<roll_number>_<filename>
    filename = f"assign_{assignment_id}_roll_{student.roll_number}_{file.filename}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    
    try:
        with open(filepath, "wb") as f:
            f.write(file.file.read())
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")
        
    # Check if a submission already exists to overwrite or update
    existing_sub = db.query(Submission).filter(
        Submission.assignment_id == assignment_id,
        Submission.student_id == student.id
    ).first()
    
    db_filepath = f"/uploads/{filename}"
    
    if existing_sub:
        existing_sub.file_path = db_filepath
        existing_sub.submitted_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        db.commit()
        db.refresh(existing_sub)
        return SubmissionResponse(
            id=existing_sub.id,
            assignment_id=existing_sub.assignment_id,
            student_id=existing_sub.student_id,
            file_path=existing_sub.file_path,
            submitted_at=existing_sub.submitted_at,
            grade=existing_sub.grade,
            feedback=existing_sub.feedback,
            student_name=student.name,
            student_roll=student.roll_number
        )
    else:
        new_sub = Submission(
            assignment_id=assignment_id,
            student_id=student.id,
            file_path=db_filepath,
            submitted_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        )
        db.add(new_sub)
        db.commit()
        db.refresh(new_sub)
        return SubmissionResponse(
            id=new_sub.id,
            assignment_id=new_sub.assignment_id,
            student_id=new_sub.student_id,
            file_path=new_sub.file_path,
            submitted_at=new_sub.submitted_at,
            grade=new_sub.grade,
            feedback=new_sub.feedback,
            student_name=student.name,
            student_roll=student.roll_number
        )

@router.get("/{assignment_id}/submissions", response_model=List[SubmissionResponse])
def get_assignment_submissions(
    assignment_id: int, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(require_role(["Admin", "Faculty"]))
):
    """Retrieve all submissions for a specific assignment (Faculty/Admin only)."""
    subs = db.query(Submission).filter(Submission.assignment_id == assignment_id).all()
    res = []
    for s in subs:
        student = db.query(Student).filter(Student.id == s.student_id).first()
        res.append(SubmissionResponse(
            id=s.id,
            assignment_id=s.assignment_id,
            student_id=s.student_id,
            file_path=s.file_path,
            submitted_at=s.submitted_at,
            grade=s.grade,
            feedback=s.feedback,
            student_name=student.name if student else "Unknown",
            student_roll=student.roll_number if student else "Unknown"
        ))
    return res

@router.post("/submissions/{submission_id}/grade")
def grade_submission(
    submission_id: int,
    payload: GradeSubmission,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["Admin", "Faculty"]))
):
    """Grade and provide feedback on a student submission."""
    sub = db.query(Submission).filter(Submission.id == submission_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found.")
        
    sub.grade = payload.grade
    sub.feedback = payload.feedback
    
    # Notify the student
    student = db.query(Student).filter(Student.id == sub.student_id).first()
    if student:
        notif = Notification(
            user_id=student.user_id,
            title="Assignment Graded",
            message=f"Your submission for assignment ID {sub.assignment_id} has been graded: {payload.grade}.",
            is_read=0,
            created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        )
        db.add(notif)
        
    db.commit()
    return {"detail": f"Submission graded with mark '{payload.grade}'."}

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from backend.database import get_db
from backend.models import User, Student, Timetable, Assignment, Attendance, Result
from backend.auth import get_current_user

router = APIRouter(prefix="/api/chatbot", tags=["AI Chatbot"])

class ChatPayload(BaseModel):
    message: str

@router.post("")
def chat_with_campus_bot(payload: ChatPayload, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """AI Campus chatbot answering academic queries by querying the live database."""
    query = payload.message.lower()
    
    # 1. TIMETABLE QUERIES
    if any(keyword in query for keyword in ["timetable", "schedule", "class", "lecture"]):
        # Find student details for branch/year mapping
        student = db.query(Student).filter(Student.user_id == current_user.id).first()
        if not student:
            # Fallback if admin/faculty or student profile missing
            classes = db.query(Timetable).all()
            if not classes:
                return {"response": "The campus timetable is currently empty. Admins can insert classes."}
            summary = "\n".join([f"- {c.day} {c.time_slot}: {c.subject} in {c.room} ({c.faculty_name})" for c in classes[:5]])
            return {"response": f"Here are some scheduled classes on campus:\n{summary}"}
        
        # Query timetable for student's branch/year
        classes = db.query(Timetable).filter(
            Timetable.branch == student.branch,
            Timetable.year == student.year
        ).all()
        
        if not classes:
            return {"response": f"I couldn't find any scheduled classes for your branch '{student.branch}' ({student.year})."}
            
        summary = "\n".join([f"• **{c.day} ({c.time_slot})**: {c.subject} in {c.room} by {c.faculty_name}" for c in classes])
        return {"response": f"Sure, {student.name}! Here is your academic schedule for **{student.branch} ({student.year})**:\n\n{summary}"}

    # 2. ASSIGNMENT QUERIES
    elif any(keyword in query for keyword in ["assignment", "homework", "task", "project"]):
        assignments = db.query(Assignment).all()
        if not assignments:
            return {"response": "Great news! There are no active homework assignments posted on the system."}
            
        summary = "\n".join([f"• **{a.subject}**: {a.title} (Due: {a.due_date})" for a in assignments])
        return {"response": f"Here are the active assignments posted on the notice board:\n\n{summary}"}

    # 3. ATTENDANCE QUERIES
    elif "attendance" in query:
        if current_user.role != "Student":
            total_students = db.query(Student).count()
            return {"response": f"Hello {current_user.username}. As faculty/admin, you can check student rosters. There are {total_students} students registered."}
            
        student = db.query(Student).filter(Student.user_id == current_user.id).first()
        if not student:
            return {"response": "Student profile not found. Please register your profile."}
            
        total = db.query(Attendance).filter(Attendance.student_id == student.id).count()
        attended = db.query(Attendance).filter(Attendance.student_id == student.id, Attendance.status == "Present").count()
        
        if total == 0:
            return {"response": f"Hi {student.name}, no attendance records have been registered for you yet."}
            
        percentage = round((attended / total * 100.0), 1)
        status_msg = "Excellent job!" if percentage >= 75.0 else "Please attend more classes to meet the minimum 75% requirement."
        return {"response": f"Hello {student.name}, your attendance breakdown is:\n- **Total Classes**: {total}\n- **Attended**: {attended}\n- **Percentage**: {percentage}%\n\n{status_msg}"}

    # 4. RESULTS / MARKS QUERIES
    elif any(keyword in query for keyword in ["result", "marks", "grade", "score", "exam"]):
        if current_user.role != "Student":
            return {"response": f"Hello {current_user.username}, exam grading is active on the system. You can view all records in the results directory."}
            
        student = db.query(Student).filter(Student.user_id == current_user.id).first()
        if not student:
            return {"response": "Student profile not found."}
            
        results = db.query(Result).filter(Result.student_id == student.id).all()
        if not results:
            return {"response": f"Hello {student.name}, no exam marks have been posted for your profile yet."}
            
        summary = "\n".join([f"• **{r.subject}** (Semester {r.semester}): Marks: **{r.marks}/100** | Grade: **{r.grade}**" for r in results])
        return {"response": f"Here is your academic grade sheet, {student.name}:\n\n{summary}"}

    # 5. GENERAL / GREETINGS
    elif any(keyword in query for keyword in ["hi", "hello", "hey", "who are you", "help"]):
        return {"response": f"Hello {current_user.username}! I am your Smart Campus AI assistant. 🎓🤖\n\nYou can ask me queries like:\n- *'What is my timetable today?'*\n- *'Check my class attendance percentage'* \n- *'Show my marks or final exam grades'* \n- *'Do we have any homework assignments due?'*"}

    # FALLBACK
    else:
        return {"response": "I'm not sure about that. Try asking about your 'timetable', 'attendance', 'assignments', or 'exam results', and I will fetch the live details for you!"}

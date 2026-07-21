import os
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from backend.models import User, Student, Faculty, Announcement, Assignment, Attendance, Result, Timetable, Notification
from backend.auth import hash_password

def seed_db(db: Session):
    """Seed initial smart campus mock data for testing and walkthroughs."""
    # 1. Check if users are already seeded
    user_count = db.query(User).count()
    if user_count > 0:
        return
        
    print("Seeding database with sample records...")
    
    # 2. Add Users
    admin_pwd = hash_password("admin")
    faculty_pwd = hash_password("smith_faculty")
    student_pwd = hash_password("CS202604")
    
    admin = User(
        username="admin",
        password_hash=admin_pwd,
        role="Admin",
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )
    faculty_user = User(
        username="smith_faculty",
        password_hash=faculty_pwd,
        role="Faculty",
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )
    student_user = User(
        username="CS202604",
        password_hash=student_pwd,
        role="Student",
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )
    
    db.add(admin)
    db.add(faculty_user)
    db.add(student_user)
    db.flush()
    
    # 3. Profiles
    faculty_prof = Faculty(
        user_id=faculty_user.id,
        name="Dr. Alan Smith",
        department="Computer Science & Engineering",
        designation="Professor",
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )
    student_prof = Student(
        user_id=student_user.id,
        name="John Doe",
        roll_number="CS202604",
        branch="Computer Science & Engineering",
        year="3rd Year (Junior)",
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        updated_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )
    db.add(faculty_prof)
    db.add(student_prof)
    db.flush()
    
    # 4. Announcements
    a1 = Announcement(
        title="Welcome to the Smart Campus Portal",
        content="We are excited to launch our brand new AI-powered Smart Campus Student Management Portal. Students and faculty can view their schedules, manage assignments, log attendance, and consult the AI chat helper.",
        author_id=admin.id,
        created_at=(datetime.now() - timedelta(days=2)).strftime("%Y-%m-%d %H:%M:%S")
    )
    a2 = Announcement(
        title="Mid-Semester Technical Symposia",
        content="The annual technical symposium 'NECAI 2026' is scheduled to run next month. Register on the official portal to secure your participation slots.",
        author_id=faculty_user.id,
        created_at=(datetime.now() - timedelta(hours=5)).strftime("%Y-%m-%d %H:%M:%S")
    )
    db.add(a1)
    db.add(a2)
    
    # 5. Assignments
    assign = Assignment(
        title="Artificial Intelligence Project Proposal",
        description="Submit a 2-page research proposal outlining your selected final project topic, methodology, and AI algorithms.",
        due_date=(datetime.now() + timedelta(days=5)).strftime("%Y-%m-%d"),
        subject="Artificial Intelligence",
        created_by_id=faculty_user.id,
        created_at=(datetime.now() - timedelta(days=1)).strftime("%Y-%m-%d %H:%M:%S")
    )
    db.add(assign)
    
    # 6. Attendance logs for John Doe
    att1 = Attendance(
        student_id=student_prof.id,
        date=(datetime.now() - timedelta(days=2)).strftime("%Y-%m-%d"),
        status="Present",
        subject="Artificial Intelligence",
        marked_by_id=faculty_user.id
    )
    att2 = Attendance(
        student_id=student_prof.id,
        date=(datetime.now() - timedelta(days=1)).strftime("%Y-%m-%d"),
        status="Present",
        subject="Computer Networks",
        marked_by_id=faculty_user.id
    )
    att3 = Attendance(
        student_id=student_prof.id,
        date=datetime.now().strftime("%Y-%m-%d"),
        status="Absent",
        subject="Compiler Design",
        marked_by_id=faculty_user.id
    )
    db.add(att1)
    db.add(att2)
    db.add(att3)
    
    # 7. Results for John Doe
    res1 = Result(
        student_id=student_prof.id,
        subject="Artificial Intelligence",
        marks=88,
        grade="A",
        semester="5"
    )
    res2 = Result(
        student_id=student_prof.id,
        subject="Computer Networks",
        marks=92,
        grade="A+",
        semester="5"
    )
    res3 = Result(
        student_id=student_prof.id,
        subject="Software Engineering",
        marks=79,
        grade="B",
        semester="5"
    )
    db.add(res1)
    db.add(res2)
    db.add(res3)
    
    # 8. Notifications for John Doe
    n1 = Notification(
        user_id=student_user.id,
        title="Welcome to Smart Campus",
        message="Your student profile is successfully connected to your account. Feel free to explore your timetable and chatbot.",
        is_read=0,
        created_at=(datetime.now() - timedelta(days=2)).strftime("%Y-%m-%d %H:%M:%S")
    )
    n2 = Notification(
        user_id=student_user.id,
        title="New Assignment Posted",
        message="Dr. Alan Smith posted: Artificial Intelligence Project Proposal. Due date: 5 days from now.",
        is_read=0,
        created_at=(datetime.now() - timedelta(days=1)).strftime("%Y-%m-%d %H:%M:%S")
    )
    db.add(n1)
    db.add(n2)
    
    # 9. Verify Timetable counts, seed if empty
    tt_count = db.query(Timetable).count()
    if tt_count == 0:
        t1 = Timetable(
            branch="Computer Science & Engineering",
            year="3rd Year (Junior)",
            day="Monday",
            time_slot="09:00 - 10:00",
            subject="Artificial Intelligence",
            room="Room 301",
            faculty_name="Dr. Alan Smith"
        )
        t2 = Timetable(
            branch="Computer Science & Engineering",
            year="3rd Year (Junior)",
            day="Monday",
            time_slot="10:15 - 11:15",
            subject="Compiler Design",
            room="Room 301",
            faculty_name="Prof. Davis"
        )
        t3 = Timetable(
            branch="Computer Science & Engineering",
            year="3rd Year (Junior)",
            day="Tuesday",
            time_slot="09:00 - 10:00",
            subject="Computer Networks",
            room="Room 302",
            faculty_name="Dr. Miller"
        )
        t4 = Timetable(
            branch="Computer Science & Engineering",
            year="3rd Year (Junior)",
            day="Wednesday",
            time_slot="11:30 - 12:30",
            subject="Software Engineering",
            room="Room 301",
            faculty_name="Mrs. Wilson"
        )
        db.add(t1)
        db.add(t2)
        db.add(t3)
        db.add(t4)
        
    db.commit()
    print("Database seeding completed.")

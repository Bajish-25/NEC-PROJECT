from pydantic import BaseModel, Field
from typing import Optional, List

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    username: str

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None

# User Schemas
class UserBase(BaseModel):
    username: str
    role: str

class UserCreate(BaseModel):
    username: str
    password: str
    role: str = "Student"  # Student, Faculty, Admin

class UserResponse(UserBase):
    id: int
    created_at: str

    class Config:
        from_attributes = True

# Student Schemas
class StudentBase(BaseModel):
    name: str
    roll_number: str
    branch: str
    year: str

class StudentCreate(StudentBase):
    pass

class StudentUpdate(BaseModel):
    name: Optional[str] = None
    branch: Optional[str] = None
    year: Optional[str] = None

class StudentResponse(StudentBase):
    id: int
    user_id: int
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True

# Faculty Schemas
class FacultyBase(BaseModel):
    name: str
    department: str
    designation: str

class FacultyCreate(FacultyBase):
    pass

class FacultyResponse(FacultyBase):
    id: int
    user_id: int
    created_at: str

    class Config:
        from_attributes = True

# Attendance Schemas
class AttendanceBase(BaseModel):
    date: str
    status: str  # Present, Absent
    subject: str

class AttendanceCreate(BaseModel):
    student_id: int
    date: str
    status: str
    subject: str

class AttendanceResponse(AttendanceBase):
    id: int
    student_id: int
    marked_by_id: int
    student: Optional[StudentBase] = None

    class Config:
        from_attributes = True

# Announcement Schemas
class AnnouncementBase(BaseModel):
    title: str
    content: str

class AnnouncementCreate(AnnouncementBase):
    pass

class AnnouncementResponse(AnnouncementBase):
    id: int
    author_id: int
    created_at: str
    author_name: Optional[str] = None

    class Config:
        from_attributes = True

# Assignment & Submission Schemas
class AssignmentBase(BaseModel):
    title: str
    description: str
    due_date: str
    subject: str

class AssignmentCreate(AssignmentBase):
    pass

class AssignmentResponse(AssignmentBase):
    id: int
    created_by_id: int
    created_at: str

    class Config:
        from_attributes = True

class SubmissionCreate(BaseModel):
    assignment_id: int

class SubmissionResponse(BaseModel):
    id: int
    assignment_id: int
    student_id: int
    file_path: str
    submitted_at: str
    grade: Optional[str] = None
    feedback: Optional[str] = None
    student_name: Optional[str] = None
    student_roll: Optional[str] = None

    class Config:
        from_attributes = True

class GradeSubmission(BaseModel):
    grade: str
    feedback: Optional[str] = None

# Timetable Schemas
class TimetableBase(BaseModel):
    branch: str
    year: str
    day: str
    time_slot: str
    subject: str
    room: str
    faculty_name: str

class TimetableResponse(TimetableBase):
    id: int

    class Config:
        from_attributes = True

# Result Schemas
class ResultBase(BaseModel):
    subject: str
    marks: int
    grade: str
    semester: str

class ResultCreate(ResultBase):
    student_id: int

class ResultResponse(ResultBase):
    id: int
    student_id: int

    class Config:
        from_attributes = True

# Notification Schemas
class NotificationBase(BaseModel):
    title: str
    message: str

class NotificationResponse(NotificationBase):
    id: int
    user_id: int
    is_read: int
    created_at: str

    class Config:
        from_attributes = True

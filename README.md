# Smart Campus AI Portal

A modern, full-stack, data-driven **Smart Campus Student & Faculty Management Web Application** with an integrated database-aware AI Chatbot. It leverages a **FastAPI backend** (Python) and a premium, responsive **JSON-Driven Single Page Application (SPA) frontend** (HTML/CSS/JS).

---

## Features

1. **JSON-Driven UI Engine:** The user interfaces are dynamically rendered by a client-side JavaScript engine (`static/app.js`) matching configurations in `frontend/*.json`.
2. **Secure Access Roles:** Integrated JWT token-based authentication supporting three access tiers: `Admin`, `Faculty`, and `Student`.
3. **Database Roster CRUD:** Complete student and faculty directories with sqlite operations mapped via SQLAlchemy.
4. **Attendance Logging:** Faculty members can mark session attendance rosters, and students can view their cumulative lecture attendance logs.
5. **Assignments Board:** Faculty can post assignments and review uploads; students can submit assignment documents.
6. **Smart AI Chatbot:** Interactive campus assistant querying live database schedules, grades, attendance rates, and assignments.
7. **Notice Broadcasts & Alerts:** Administrative circular board with automated toaster alert popups.
8. **Responsive Presentation:** Glassmorphism card elements, dark-mode animations, and custom typography using Google Fonts (Outfit).

---

## Directory Structure

```
smart-campus-ai/
│
├── backend/
│   ├── app.py              # Main application initializer
│   ├── database.py         # SQLAlchemy connection configs
│   ├── models.py           # SQLAlchemy entity classes
│   ├── schemas.py          # Pydantic input schemas
│   ├── auth.py             # Password hash & JWT verification dependencies
│   ├── utils.py            # SQLite database seeding records
│   ├── requirements.txt    # Python packages list
│   └── routers/
│         ├── login.py
│         ├── register.py
│         ├── students.py
│         ├── faculty.py
│         ├── attendance.py
│         ├── announcements.py
│         ├── assignments.py
│         ├── chatbot.py
│         └── notifications.py
│
├── frontend/               # JSON Configuration Schemas for Pages
│   ├── login.json
│   ├── register.json
│   ├── dashboard.json
│   ├── profile.json
│   ├── attendance.json
│   ├── announcements.json
│   ├── assignments.json
│   ├── timetable.json
│   ├── results.json
│   ├── chatbot.json
│   └── settings.json
│
├── uploads/                # Submitted assignment papers repository
├── static/                 # Front-End SPA Client
│   ├── index.html
│   ├── style.css
│   └── app.js
│
├── README.md
└── database.sql            # Master database schema script
```

---

## Getting Started

### 1. Prerequisites
- Python 3.8 or above installed on the machine.

### 2. Setup Virtual Environment & Install Dependencies
Run the following commands in the workspace root directory:

```powershell
# Create a virtual environment
python -m venv venv

# Activate the virtual environment
.\venv\Scripts\activate

# Install required python packages
pip install -r backend/requirements.txt
```

### 3. Run the Backend Dev Server
Expose the FastAPI app using Uvicorn:

```powershell
uvicorn backend.app:app --reload --port 8000
```

The application client will be hosted locally at: [http://127.0.0.1:8000](http://127.0.0.1:8000)

---

## Seeded Accounts for Testing

The database is pre-seeded with these testing profiles:

| Account Role | Username | Password | Linked Profile / Notes |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin` | Super User |
| **Faculty** | `smith_faculty` | `smith_faculty` | Dr. Alan Smith (CSE Dept) |
| **Student** | `CS202604` | `CS202604` | John Doe (3rd Year Junior) |

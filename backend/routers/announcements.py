from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List
from backend.database import get_db
from backend.models import Announcement, User, Notification
from backend.auth import get_current_user, require_role
from backend.schemas import AnnouncementResponse, AnnouncementCreate

router = APIRouter(prefix="/api/announcements", tags=["Announcements"])

@router.get("", response_model=List[AnnouncementResponse])
def get_announcements(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Retrieve all campus announcements, sorted newest first."""
    announcements = db.query(Announcement).order_by(Announcement.id.desc()).all()
    
    # Map authors to response objects
    res = []
    for a in announcements:
        author = db.query(User).filter(User.id == a.author_id).first()
        author_name = author.username if author else "Unknown"
        res.append(AnnouncementResponse(
            id=a.id,
            title=a.title,
            content=a.content,
            author_id=a.author_id,
            created_at=a.created_at,
            author_name=author_name
        ))
    return res

@router.get("/count")
def get_announcements_count(db: Session = Depends(get_db)):
    """Retrieve the count of active announcements."""
    count = db.query(Announcement).count()
    return {"count": count}

@router.post("", response_model=AnnouncementResponse, status_code=status.HTTP_201_CREATED)
def create_announcement(
    payload: AnnouncementCreate, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(require_role(["Admin", "Faculty"]))
):
    """Post an announcement. Broadcasters also push notification cards to all students."""
    new_announcement = Announcement(
        title=payload.title,
        content=payload.content,
        author_id=current_user.id,
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )
    db.add(new_announcement)
    db.flush()
    
    # Dispatch notification to all users
    all_users = db.query(User).all()
    for u in all_users:
        notif = Notification(
            user_id=u.id,
            title=f"New Notice: {payload.title}",
            message=payload.content[:150] + ("..." if len(payload.content) > 150 else ""),
            is_read=0,
            created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        )
        db.add(notif)
        
    db.commit()
    db.refresh(new_announcement)
    
    # Format author name
    author_name = current_user.username
    return AnnouncementResponse(
        id=new_announcement.id,
        title=new_announcement.title,
        content=new_announcement.content,
        author_id=new_announcement.author_id,
        created_at=new_announcement.created_at,
        author_name=author_name
    )

@router.delete("/{announcement_id}")
def delete_announcement(
    announcement_id: int, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    """Delete an announcement. Users can only delete their own notices unless they are Admin."""
    ann = db.query(Announcement).filter(Announcement.id == announcement_id).first()
    if not ann:
        raise HTTPException(status_code=404, detail="Announcement not found")
        
    if current_user.role != "Admin" and ann.author_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access Denied: You cannot delete this notice.")
        
    db.delete(ann)
    db.commit()
    return {"detail": "Announcement deleted successfully."}

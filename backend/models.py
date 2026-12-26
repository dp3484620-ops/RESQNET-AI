
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Boolean,
    DateTime,
    Text
)
from sqlalchemy.sql import func

from backend.database import Base


# ==========================================
# 1. USER TABLE
# ==========================================

class User(Base):

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    full_name = Column(String(100), nullable=True)

    phone_number = Column(String(20), nullable=True)

    email = Column(String(120), unique=True, nullable=True)

    # User's selected application mode
    user_mode = Column(String(50), nullable=False)

    # Vehicle details (mainly for Rider / Driver)
    vehicle_type = Column(String(50), nullable=True)

    vehicle_number = Column(String(30), nullable=True)

    # Emergency contact
    emergency_contact_name = Column(String(100), nullable=True)

    emergency_contact_phone = Column(String(20), nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


# ==========================================
# 2. INCIDENT TABLE
# ==========================================

class Incident(Base):

    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)

    # Incident identification
    incident_code = Column(String(50), unique=True, index=True)

    # Reporter information
    reporter_id = Column(Integer, nullable=True)

    reporter_mode = Column(String(50), nullable=False)

    reporter_name = Column(String(100), nullable=True)

    reporter_phone = Column(String(20), nullable=True)

    # Accident location
    accident_latitude = Column(Float, nullable=True)

    accident_longitude = Column(Float, nullable=True)

    accident_address = Column(Text, nullable=True)

    location_accuracy = Column(Float, nullable=True)

    # Reporter location (separate from accident location)
    reporter_latitude = Column(Float, nullable=True)

    reporter_longitude = Column(Float, nullable=True)

    # Victim location (if known)
    victim_latitude = Column(Float, nullable=True)

    victim_longitude = Column(Float, nullable=True)

    # Vehicle information
    vehicle_type = Column(String(50), nullable=True)

    vehicle_number = Column(String(30), nullable=True)

    # Incident details
    description = Column(Text, nullable=True)

    source = Column(String(50), nullable=False, default="manual")

    # Emergency status
    status = Column(
        String(50),
        nullable=False,
        default="reported"
    )

    is_verified = Column(Boolean, default=False)

    # Date and time
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

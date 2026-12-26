
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, ConfigDict


# ==================================================
# USER SCHEMAS
# ==================================================

class UserCreate(BaseModel):

    full_name: Optional[str] = None

    phone_number: Optional[str] = None

    email: Optional[str] = None

    user_mode: str

    vehicle_type: Optional[str] = None

    vehicle_number: Optional[str] = None

    emergency_contact_name: Optional[str] = None

    emergency_contact_phone: Optional[str] = None


# Used when updating an existing user profile
class UserUpdate(BaseModel):

    full_name: Optional[str] = None

    phone_number: Optional[str] = None

    email: Optional[str] = None

    vehicle_type: Optional[str] = None

    vehicle_number: Optional[str] = None

    emergency_contact_name: Optional[str] = None

    emergency_contact_phone: Optional[str] = None


class UserResponse(UserCreate):

    id: int

    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# ==================================================
# INCIDENT SCHEMAS
# ==================================================

class IncidentCreate(BaseModel):

    reporter_id: Optional[int] = None

    reporter_mode: str

    reporter_name: Optional[str] = None

    reporter_phone: Optional[str] = None

    accident_latitude: Optional[float] = Field(
        default=None,
        ge=-90,
        le=90
    )

    accident_longitude: Optional[float] = Field(
        default=None,
        ge=-180,
        le=180
    )

    accident_address: Optional[str] = None

    location_accuracy: Optional[float] = Field(
        default=None,
        ge=0
    )

    reporter_latitude: Optional[float] = Field(
        default=None,
        ge=-90,
        le=90
    )

    reporter_longitude: Optional[float] = Field(
        default=None,
        ge=-180,
        le=180
    )

    victim_latitude: Optional[float] = Field(
        default=None,
        ge=-90,
        le=90
    )

    victim_longitude: Optional[float] = Field(
        default=None,
        ge=-180,
        le=180
    )

    vehicle_type: Optional[str] = None

    vehicle_number: Optional[str] = None

    description: Optional[str] = None

    source: str = "manual"


class IncidentResponse(BaseModel):

    id: int

    incident_code: Optional[str] = None

    reporter_mode: str

    accident_latitude: Optional[float] = None

    accident_longitude: Optional[float] = None

    accident_address: Optional[str] = None

    vehicle_type: Optional[str] = None

    description: Optional[str] = None

    status: str

    is_verified: bool

    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class IncidentStatusUpdate(BaseModel):

    status: str


# ==================================================
# GPS LOCATION SCHEMA
# ==================================================

class LocationUpdate(BaseModel):

    latitude: float = Field(
        ge=-90,
        le=90
    )

    longitude: float = Field(
        ge=-180,
        le=180
    )

    accuracy: Optional[float] = Field(
        default=None,
        ge=0
    )

    speed: Optional[float] = Field(
        default=None,
        ge=0
    )

    recorded_at: Optional[datetime] = None


# ==================================================
# SMART GUARD RESPONSE SCHEMA
# ==================================================

class SmartGuardResponse(BaseModel):

    incident_id: Optional[int] = None

    response: str

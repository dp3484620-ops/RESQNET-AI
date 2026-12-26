
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import Incident
from backend.schemas import (
    IncidentCreate,
    IncidentResponse,
    IncidentStatusUpdate
)
from backend.routes.auth import require_responder


router = APIRouter(
    prefix="/api/incidents",
    tags=["Accident Reports"]
)


ALLOWED_STATUSES = {
    "reported",
    "under_review",
    "verified",
    "ambulance_assigned",
    "hospital_notified",
    "resolved",
    "cancelled"
}


# 1. REPORT A NEW ACCIDENT
# Public endpoint: riders and bystanders can report accidents.

@router.post("/", response_model=IncidentResponse)
def create_incident(
    incident_data: IncidentCreate,
    db: Session = Depends(get_db)
):

    incident_code = "RESQ-" + uuid4().hex[:8].upper()

    new_incident = Incident(
        incident_code=incident_code,
        reporter_id=incident_data.reporter_id,
        reporter_mode=incident_data.reporter_mode,
        reporter_name=incident_data.reporter_name,
        reporter_phone=incident_data.reporter_phone,
        accident_latitude=incident_data.accident_latitude,
        accident_longitude=incident_data.accident_longitude,
        accident_address=incident_data.accident_address,
        location_accuracy=incident_data.location_accuracy,
        reporter_latitude=incident_data.reporter_latitude,
        reporter_longitude=incident_data.reporter_longitude,
        victim_latitude=incident_data.victim_latitude,
        victim_longitude=incident_data.victim_longitude,
        vehicle_type=incident_data.vehicle_type,
        vehicle_number=incident_data.vehicle_number,
        description=incident_data.description,
        source=incident_data.source,
        status="reported",
        is_verified=False
    )

    db.add(new_incident)
    db.commit()
    db.refresh(new_incident)

    return new_incident


# 2. GET ALL ACCIDENT REPORTS
# Protected: authorised responders only.

@router.get(
    "/",
    response_model=list[IncidentResponse],
    dependencies=[Depends(require_responder)]
)
def get_all_incidents(
    db: Session = Depends(get_db)
):

    incidents = (
        db.query(Incident)
        .order_by(Incident.id.desc())
        .all()
    )

    return incidents


# 3. GET A PARTICULAR ACCIDENT
# Protected: authorised responders only.

@router.get(
    "/{incident_id}",
    response_model=IncidentResponse,
    dependencies=[Depends(require_responder)]
)
def get_incident(
    incident_id: int,
    db: Session = Depends(get_db)
):

    incident = (
        db.query(Incident)
        .filter(Incident.id == incident_id)
        .first()
    )

    if incident is None:
        raise HTTPException(
            status_code=404,
            detail="Incident not found"
        )

    return incident


# 4. UPDATE ACCIDENT STATUS
# Protected: authorised responders only.

@router.patch(
    "/{incident_id}/status",
    response_model=IncidentResponse,
    dependencies=[Depends(require_responder)]
)
def update_incident_status(
    incident_id: int,
    status_data: IncidentStatusUpdate,
    db: Session = Depends(get_db)
):

    incident = (
        db.query(Incident)
        .filter(Incident.id == incident_id)
        .first()
    )

    if incident is None:
        raise HTTPException(
            status_code=404,
            detail="Incident not found"
        )

    if status_data.status not in ALLOWED_STATUSES:
        raise HTTPException(
            status_code=400,
            detail="Invalid incident status"
        )

    incident.status = status_data.status

    if status_data.status == "verified":
        incident.is_verified = True

    db.commit()
    db.refresh(incident)

    return incident

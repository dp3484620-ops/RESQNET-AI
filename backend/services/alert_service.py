
from datetime import datetime, timezone
from uuid import uuid4


# ==========================================
# RESQNET AI EMERGENCY ALERT SERVICE
# ==========================================

def create_emergency_alert(
    user_id: int,
    alert_type: str,
    latitude: float = None,
    longitude: float = None,
    accuracy: float = None,
    vehicle_type: str = None,
    emergency_contact: str = None
) -> dict:

    alert_id = "ALERT-" + uuid4().hex[:8].upper()

    alert = {
        "alert_id": alert_id,
        "user_id": user_id,
        "alert_type": alert_type,
        "location": {
            "latitude": latitude,
            "longitude": longitude,
            "accuracy_meters": accuracy
        },
        "vehicle_type": vehicle_type,
        "emergency_contact": emergency_contact,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "status": "pending",
        "message": "Emergency alert prepared for command centre."
    }

    return alert


# ==========================================
# RIDER REQUESTS HELP
# ==========================================

def create_help_alert(
    user_id: int,
    latitude: float = None,
    longitude: float = None,
    accuracy: float = None,
    vehicle_type: str = None,
    emergency_contact: str = None
) -> dict:

    return create_emergency_alert(
        user_id=user_id,
        alert_type="rider_requested_help",
        latitude=latitude,
        longitude=longitude,
        accuracy=accuracy,
        vehicle_type=vehicle_type,
        emergency_contact=emergency_contact
    )


# ==========================================
# NO RESPONSE TO SAFETY CONFIRMATION
# ==========================================

def create_no_response_alert(
    user_id: int,
    latitude: float = None,
    longitude: float = None,
    accuracy: float = None,
    vehicle_type: str = None,
    emergency_contact: str = None
) -> dict:

    return create_emergency_alert(
        user_id=user_id,
        alert_type="no_response",
        latitude=latitude,
        longitude=longitude,
        accuracy=accuracy,
        vehicle_type=vehicle_type,
        emergency_contact=emergency_contact
    )


# ==========================================
# FORMAT ALERT FOR COMMAND CENTRE
# ==========================================

def format_command_centre_alert(alert: dict) -> dict:

    return {
        "alert_id": alert["alert_id"],
        "user_id": alert["user_id"],
        "emergency_type": alert["alert_type"],
        "latitude": alert["location"]["latitude"],
        "longitude": alert["location"]["longitude"],
        "location_accuracy": alert["location"]["accuracy_meters"],
        "vehicle_type": alert["vehicle_type"],
        "created_at": alert["created_at"],
        "status": alert["status"]
    }

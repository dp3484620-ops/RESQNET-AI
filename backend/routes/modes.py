
from fastapi import APIRouter


# Create router for user modes
router = APIRouter(
    prefix="/api/modes",
    tags=["User Modes"]
)


# ==========================================
# FOUR RESQNET AI USER MODES
# ==========================================

USER_MODES = [

    {
        "id": "rider_driver",
        "name": "Rider / Driver",
        "description": "For people travelling in any type of vehicle.",
        "features": [
            "Start and end trip",
            "Smart Guard monitoring",
            "Emergency SOS",
            "Share GPS location",
            "Emergency contact details"
        ]
    },

    {
        "id": "bystander",
        "name": "Bystander",
        "description": "For people present near an accident.",
        "features": [
            "Report an accident",
            "Share accident location",
            "Provide victim information",
            "Request emergency assistance"
        ]
    },

    {
        "id": "remote_reporter",
        "name": "Remote Reporter",
        "description": "For people reporting an accident remotely.",
        "features": [
            "Report an accident remotely",
            "Select accident location on map",
            "Provide incident information",
            "Track incident status"
        ]
    },

    {
        "id": "emergency_responder",
        "name": "Emergency Responder",
        "description": "For authorised ambulance and hospital staff.",
        "features": [
            "Receive incident alerts",
            "View incident location",
            "Update response status",
            "Coordinate emergency assistance"
        ],
        "requires_authorisation": True
    }

]


# ==========================================
# GET ALL USER MODES
# ==========================================

@router.get("/")
def get_all_modes():

    return {
        "total_modes": len(USER_MODES),
        "modes": USER_MODES
    }


# ==========================================
# GET A PARTICULAR USER MODE
# ==========================================

@router.get("/{mode_id}")
def get_mode(mode_id: str):

    for mode in USER_MODES:

        if mode["id"] == mode_id:

            return {
                "success": True,
                "mode": mode
            }

    return {
        "success": False,
        "message": "User mode not found"
    }


from fastapi import APIRouter, HTTPException
from geopy.geocoders import Nominatim
from geopy.exc import GeocoderServiceError

from backend.schemas import LocationUpdate


# ==========================================
# CREATE LOCATION ROUTER
# ==========================================

router = APIRouter(
    prefix="/api/location",
    tags=["GPS and Location"]
)


# ==========================================
# CREATE GEOCODING SERVICE
# ==========================================

geolocator = Nominatim(
    user_agent="RESQNET_AI_Prototype"
)


# ==========================================
# 1. CONVERT GPS COORDINATES INTO ADDRESS
# ==========================================

@router.post("/address")
def get_location_address(location: LocationUpdate):

    try:

        address = geolocator.reverse(
            (
                location.latitude,
                location.longitude
            ),
            exactly_one=True,
            timeout=10
        )

        if address is None:

            return {
                "success": False,
                "message": "Address could not be found.",
                "latitude": location.latitude,
                "longitude": location.longitude
            }

        return {
            "success": True,

            "latitude": location.latitude,
            "longitude": location.longitude,

            "address": address.address,

            "accuracy_meters": location.accuracy,

            "speed_mps": location.speed,

            "recorded_at": location.recorded_at,

            "message": "Location address retrieved successfully."
        }

    except GeocoderServiceError:

        raise HTTPException(
            status_code=503,
            detail="Location service is temporarily unavailable."
        )

    except Exception:

        raise HTTPException(
            status_code=500,
            detail="Unable to process location."
        )


# ==========================================
# 2. CHECK LOCATION SERVICE
# ==========================================

@router.get("/health")
def location_health():

    return {
        "service": "RESQNET AI Location Service",
        "status": "available",
        "map_provider": "OpenStreetMap"
    }

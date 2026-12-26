
from datetime import datetime, timezone, timedelta
from math import radians, sin, cos, sqrt, atan2

from fastapi import APIRouter, HTTPException

from backend.schemas import LocationUpdate, SmartGuardResponse


# --------------------------------------------------
# ROUTER CONFIGURATION
# --------------------------------------------------

router = APIRouter(
    prefix="/api/smart-guard",
    tags=["Smart Guard"]
)


# --------------------------------------------------
# PROTOTYPE DETECTION SETTINGS
# --------------------------------------------------

MIN_MOVING_SPEED_KMH = 20

STOPPED_SPEED_KMH = 3

SUSPICIOUS_STOP_SECONDS = 45

SAFETY_COUNTDOWN_SECONDS = 120


# --------------------------------------------------
# TEMPORARY ACTIVE TRIP STORAGE
# --------------------------------------------------

ACTIVE_TRIPS = {}


# --------------------------------------------------
# CALCULATE DISTANCE BETWEEN TWO GPS LOCATIONS
# --------------------------------------------------

def calculate_distance(lat1, lon1, lat2, lon2):

    earth_radius = 6371000

    lat1 = radians(lat1)
    lon1 = radians(lon1)

    lat2 = radians(lat2)
    lon2 = radians(lon2)

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        sin(dlat / 2) ** 2
        + cos(lat1) * cos(lat2)
        * sin(dlon / 2) ** 2
    )

    c = 2 * atan2(sqrt(a), sqrt(1 - a))

    return earth_radius * c


# --------------------------------------------------
# CHECK WHETHER SAFETY COUNTDOWN HAS EXPIRED
# --------------------------------------------------

def check_safety_timeout(trip):

    if trip["status"] != "awaiting_confirmation":
        return

    deadline = trip["prompt_deadline"]

    if deadline is None:
        return

    now = datetime.now(timezone.utc)

    if now >= deadline:

        trip["status"] = "suspected_emergency"

        trip["last_alert"] = {
            "type": "no_response",
            "time": now.isoformat()
        }

        trip["prompt_deadline"] = None


# --------------------------------------------------
# START A NEW TRIP
# --------------------------------------------------

@router.post("/start/{user_id}")
def start_trip(user_id: int):

    if user_id in ACTIVE_TRIPS:

        if ACTIVE_TRIPS[user_id]["status"] != "trip_ended":

            raise HTTPException(
                status_code=400,
                detail="An active trip already exists."
            )


    ACTIVE_TRIPS[user_id] = {

        "status": "monitoring",

        "last_location": None,

        "last_moving_time": None,

        "stop_started_at": None,

        "prompt_deadline": None,

        "last_update": None,

        "last_alert": None

    }


    return {

        "success": True,

        "message": "Smart Guard trip monitoring started.",

        "user_id": user_id,

        "status": "monitoring"

    }


# --------------------------------------------------
# RECEIVE LIVE GPS LOCATION
# --------------------------------------------------

@router.post("/location/{user_id}")
def update_trip_location(
    user_id: int,
    location: LocationUpdate
):

    trip = ACTIVE_TRIPS.get(user_id)

    if trip is None:

        raise HTTPException(
            status_code=404,
            detail="No active trip found."
        )


    if trip["status"] in {
        "suspected_emergency",
        "trip_ended"
    }:

        return {

            "status": trip["status"],

            "message": "Trip monitoring is not in normal monitoring state."

        }


    now = datetime.now(timezone.utc)


    # ----------------------------------------------
    # CHECK EXISTING COUNTDOWN
    # ----------------------------------------------

    check_safety_timeout(trip)


    if trip["status"] == "suspected_emergency":

        return {

            "status": "suspected_emergency",

            "message": "Safety confirmation timed out."

        }


    if trip["status"] == "awaiting_confirmation":

        return {

            "status": "awaiting_confirmation",

            "message": "Waiting for rider confirmation.",

            "countdown_seconds": max(
                0,
                int(
                    (
                        trip["prompt_deadline"] - now
                    ).total_seconds()
                )
            )

        }


    # ----------------------------------------------
    # CALCULATE VEHICLE SPEED
    # ----------------------------------------------

    speed_kmh = None

    if location.speed is not None:

        speed_kmh = location.speed * 3.6


    previous_location = trip["last_location"]

    previous_time = trip["last_update"]


    # Calculate speed using GPS distance if speed
    # information is unavailable.

    if speed_kmh is None and previous_location and previous_time:

        elapsed = (
            now - previous_time
        ).total_seconds()


        if elapsed > 0:

            distance = calculate_distance(

                previous_location["latitude"],

                previous_location["longitude"],

                location.latitude,

                location.longitude

            )


            speed_kmh = (
                distance / elapsed
            ) * 3.6


    # Store latest GPS information.

    trip["last_location"] = {

        "latitude": location.latitude,

        "longitude": location.longitude,

        "accuracy": location.accuracy

    }

    trip["last_update"] = now


    # ----------------------------------------------
    # UNKNOWN SPEED
    # ----------------------------------------------

    if speed_kmh is None:

        return {

            "status": trip["status"],

            "message": "GPS speed is unavailable. Monitoring continues."

        }


    # ----------------------------------------------
    # VEHICLE MOVING
    # ----------------------------------------------

    if speed_kmh >= MIN_MOVING_SPEED_KMH:

        trip["last_moving_time"] = now

        trip["stop_started_at"] = None

        trip["status"] = "monitoring"


        return {

            "status": "monitoring",

            "speed_kmh": round(speed_kmh, 2),

            "message": "Vehicle movement detected."

        }


    # ----------------------------------------------
    # POSSIBLE UNUSUAL STOP
    # ----------------------------------------------

    if (
        speed_kmh <= STOPPED_SPEED_KMH
        and trip["last_moving_time"] is not None
    ):

        if trip["stop_started_at"] is None:

            trip["stop_started_at"] = now


        stopped_seconds = (
            now - trip["stop_started_at"]
        ).total_seconds()


        if stopped_seconds >= SUSPICIOUS_STOP_SECONDS:

            trip["status"] = "awaiting_confirmation"

            trip["prompt_deadline"] = (
                now + timedelta(
                    seconds=SAFETY_COUNTDOWN_SECONDS
                )
            )


            return {

                "status": "awaiting_confirmation",

                "countdown_seconds": SAFETY_COUNTDOWN_SECONDS,

                "message": "Are you OK? Please confirm your safety."

            }


        return {

            "status": "checking_stop",

            "stopped_seconds": int(stopped_seconds),

            "message": "Checking unusual vehicle stop."

        }


    # ----------------------------------------------
    # OTHER SPEED CONDITIONS
    # ----------------------------------------------

    trip["stop_started_at"] = None


    return {

        "status": trip["status"],

        "speed_kmh": round(speed_kmh, 2),

        "message": "Monitoring trip."

    }


# --------------------------------------------------
# RIDER RESPONDS TO SAFETY PROMPT
# --------------------------------------------------

@router.post("/respond/{user_id}")
def respond_to_safety_prompt(
    user_id: int,
    response: SmartGuardResponse
):

    trip = ACTIVE_TRIPS.get(user_id)

    if trip is None:

        raise HTTPException(
            status_code=404,
            detail="No active trip found."
        )


    check_safety_timeout(trip)


    if trip["status"] == "suspected_emergency":

        return {

            "status": "suspected_emergency",

            "message": "Safety confirmation timed out."

        }


    if trip["status"] != "awaiting_confirmation":

        raise HTTPException(
            status_code=400,
            detail="No active safety prompt."
        )


    # ----------------------------------------------
    # RIDER CONFIRMS SAFETY
    # ----------------------------------------------

    if response.response == "im_ok":

        trip["status"] = "monitoring"

        trip["stop_started_at"] = None

        trip["prompt_deadline"] = None


        return {

            "status": "monitoring",

            "message": "Rider confirmed safety."

        }


    # ----------------------------------------------
    # RIDER REQUESTS HELP
    # ----------------------------------------------

    if response.response == "need_help":

        now = datetime.now(timezone.utc)

        trip["status"] = "suspected_emergency"

        trip["prompt_deadline"] = None

        trip["last_alert"] = {

            "type": "rider_requested_help",

            "time": now.isoformat()

        }


        return {

            "status": "suspected_emergency",

            "message": "Rider requested emergency assistance."

        }


    raise HTTPException(

        status_code=400,

        detail="Invalid response. Use im_ok or need_help."

    )


# --------------------------------------------------
# CHECK CURRENT TRIP STATUS
# --------------------------------------------------

@router.get("/status/{user_id}")
def get_trip_status(user_id: int):

    trip = ACTIVE_TRIPS.get(user_id)

    if trip is None:

        raise HTTPException(
            status_code=404,
            detail="No active trip found."
        )


    # IMPORTANT:
    # This also checks countdown expiry even if
    # no new GPS update has arrived.

    check_safety_timeout(trip)


    remaining_seconds = None


    if trip["prompt_deadline"] is not None:

        remaining_seconds = max(

            0,

            int(
                (
                    trip["prompt_deadline"]
                    - datetime.now(timezone.utc)
                ).total_seconds()
            )

        )


    return {

        "user_id": user_id,

        "status": trip["status"],

        "last_location": trip["last_location"],

        "countdown_seconds": remaining_seconds,

        "last_alert": trip["last_alert"]

    }


# --------------------------------------------------
# END TRIP
# --------------------------------------------------


@router.post("/end/{user_id}")
def end_trip(user_id: int):

    trip = ACTIVE_TRIPS.get(user_id)

    if trip is None:
        raise HTTPException(
            status_code=404,
            detail="No active trip found."
        )

    # Save the existing emergency alert before ending the trip.
    # Ending GPS monitoring must not erase the alert.

    previous_alert = trip.get("last_alert")

    trip["status"] = "trip_ended"

    trip["prompt_deadline"] = None

    trip["stop_started_at"] = None

    trip["last_alert"] = previous_alert

    return {
        "success": True,
        "message": "Trip monitoring stopped. Any existing emergency alert has been preserved.",
        "user_id": user_id,
        "status": "trip_ended",
        "emergency_alert_preserved": previous_alert is not None
    }


from math import radians, sin, cos, sqrt, atan2


# ==========================================
# EARTH DISTANCE CALCULATION
# ==========================================

EARTH_RADIUS_METERS = 6371000


def calculate_distance(
    latitude1: float,
    longitude1: float,
    latitude2: float,
    longitude2: float
) -> float:

    lat1 = radians(latitude1)
    lon1 = radians(longitude1)

    lat2 = radians(latitude2)
    lon2 = radians(longitude2)

    difference_latitude = lat2 - lat1
    difference_longitude = lon2 - lon1

    a = (
        sin(difference_latitude / 2) ** 2
        + cos(lat1)
        * cos(lat2)
        * sin(difference_longitude / 2) ** 2
    )

    c = 2 * atan2(
        sqrt(a),
        sqrt(1 - a)
    )

    distance = EARTH_RADIUS_METERS * c

    return distance


# ==========================================
# CALCULATE SPEED FROM GPS MOVEMENT
# ==========================================

def calculate_speed(
    distance_meters: float,
    elapsed_seconds: float
) -> float:

    if elapsed_seconds <= 0:
        return 0.0

    speed_meters_per_second = (
        distance_meters / elapsed_seconds
    )

    speed_kmh = speed_meters_per_second * 3.6

    return speed_kmh


# ==========================================
# VALIDATE GPS COORDINATES
# ==========================================

def validate_coordinates(
    latitude: float,
    longitude: float
) -> bool:

    if not -90 <= latitude <= 90:
        return False

    if not -180 <= longitude <= 180:
        return False

    return True


# ==========================================
# FORMAT LOCATION INFORMATION
# ==========================================

def format_location(
    latitude: float,
    longitude: float,
    accuracy: float = None
) -> dict:

    return {
        "latitude": latitude,
        "longitude": longitude,
        "accuracy_meters": accuracy,
        "coordinates_valid": validate_coordinates(
            latitude,
            longitude
        )
    }

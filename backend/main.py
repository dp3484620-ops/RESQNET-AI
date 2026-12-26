
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# Database connection
from backend.database import Base, engine

# Import models so SQLAlchemy knows about our database tables
from backend import models

# Import all API routes
from backend.routes import modes
from backend.routes import incidents
from backend.routes import location
from backend.routes import smart_guard
from backend.routes import users
from backend.routes import auth


# --------------------------------------------------
# PROJECT PATHS
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"


# --------------------------------------------------
# CREATE FASTAPI APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="RESQNET AI",
    description="Smart Road Accident Detection and Emergency Response Platform",
    version="1.0.0"
)


# --------------------------------------------------
# DATABASE INITIALISATION
# --------------------------------------------------

@app.on_event("startup")
def create_database_tables():
    Base.metadata.create_all(bind=engine)


# --------------------------------------------------
# CONNECT ALL BACKEND ROUTERS
# --------------------------------------------------

app.include_router(modes.router)
app.include_router(incidents.router)
app.include_router(location.router)
app.include_router(smart_guard.router)
app.include_router(users.router)
app.include_router(auth.router)

# --------------------------------------------------
# HOME PAGE
# --------------------------------------------------

@app.get("/")
def home():
    return FileResponse(FRONTEND_DIR / "index.html")


# --------------------------------------------------
# RIDER / DRIVER PAGE
# --------------------------------------------------

@app.get("/rider")
def rider_page():
    return FileResponse(FRONTEND_DIR / "rider.html")


# --------------------------------------------------
# BYSTANDER PAGE
# --------------------------------------------------

@app.get("/bystander")
def bystander_page():
    return FileResponse(FRONTEND_DIR / "bystander.html")


# --------------------------------------------------
# REMOTE REPORTER PAGE
# --------------------------------------------------

@app.get("/remote-reporter")
def remote_reporter_page():
    return FileResponse(FRONTEND_DIR / "remote_reporter.html")


# --------------------------------------------------
# EMERGENCY RESPONDER PAGE
# --------------------------------------------------

@app.get("/responder")
def responder_page():
    return FileResponse(FRONTEND_DIR / "responder.html")

@app.get("/responder-login")
def responder_login_page():
    return FileResponse(FRONTEND_DIR / "responder_login.html")
# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/api/health")
def health_check():
    return {
        "status": "running",
        "project": "RESQNET AI",
        "message": "Backend connected successfully"
    }


# --------------------------------------------------
# VEHICLE CATEGORIES
# --------------------------------------------------

VEHICLES = [
    "Motorcycle",
    "Scooter",
    "Car",
    "SUV",
    "Bus",
    "Truck",
    "Lorry",
    "Trailer",
    "Auto Rickshaw",
    "E-Rickshaw",
    "Van",
    "Ambulance",
    "Other"
]


@app.get("/api/vehicles")
def get_vehicles():
    return {
        "total_vehicles": len(VEHICLES),
        "vehicles": VEHICLES
    }


# --------------------------------------------------
# FRONTEND STATIC FILES
# --------------------------------------------------

app.mount(
    "/static",
    StaticFiles(directory=FRONTEND_DIR),
    name="static"
)

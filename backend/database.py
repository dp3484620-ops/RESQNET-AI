
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker, declarative_base

from backend.config import settings, BASE_DIR


# ==========================================
# 1. CREATE DATABASE DIRECTORY
# ==========================================

DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)


# ==========================================
# 2. DATABASE CONNECTION URL
# ==========================================

database_url = make_url(settings.DATABASE_URL)

# Convert relative SQLite paths into absolute paths
if database_url.get_backend_name() == "sqlite":

    if database_url.database not in (None, "", ":memory:"):

        db_path = Path(database_url.database)

        if not db_path.is_absolute():
            db_path = BASE_DIR / db_path

        db_path.parent.mkdir(parents=True, exist_ok=True)

        database_url = database_url.set(
            database=str(db_path)
        )


# ==========================================
# 3. CREATE DATABASE ENGINE
# ==========================================

engine_options = {}

if database_url.get_backend_name() == "sqlite":
    engine_options["connect_args"] = {
        "check_same_thread": False
    }

engine = create_engine(
    database_url,
    **engine_options
)


# ==========================================
# 4. CREATE DATABASE SESSION
# ==========================================

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)


# ==========================================
# 5. CREATE BASE CLASS FOR DATABASE MODELS
# ==========================================

Base = declarative_base()


# ==========================================
# 6. DATABASE SESSION FUNCTION
# ==========================================

def get_db():

    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()

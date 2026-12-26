
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):

    APP_NAME: str = "RESQNET AI"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    DATABASE_URL: str = "sqlite:///./data/resqnet.db"

    # Responder administrator credentials
    RESPONDER_USERNAME: str = "admin"
    RESPONDER_PASSWORD: str = "change-this-password"

    # Secret used to sign responder login sessions
    RESPONDER_TOKEN_SECRET: str = "replace-this-with-a-long-random-secret"

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()

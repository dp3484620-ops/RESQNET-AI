
import base64
import hashlib
import hmac
import json
import secrets
import time

from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel

from backend.config import settings

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


class LoginRequest(BaseModel):
    username: str
    password: str


def encode_data(data: dict) -> str:
    raw_data = json.dumps(
        data,
        separators=(",", ":")
    ).encode("utf-8")

    return base64.urlsafe_b64encode(
        raw_data
    ).decode("utf-8").rstrip("=")


def create_token(username: str) -> str:
    payload = {
        "sub": username,
        "role": "emergency_responder",
        "exp": int(time.time()) + 3600
    }

    encoded_payload = encode_data(payload)

    signature = hmac.new(
        settings.RESPONDER_TOKEN_SECRET.encode("utf-8"),
        encoded_payload.encode("utf-8"),
        hashlib.sha256
    ).digest()

    encoded_signature = base64.urlsafe_b64encode(
        signature
    ).decode("utf-8").rstrip("=")

    return encoded_payload + "." + encoded_signature


def verify_token(token: str):
    try:
        encoded_payload, encoded_signature = token.split(".")

        expected_signature = hmac.new(
            settings.RESPONDER_TOKEN_SECRET.encode("utf-8"),
            encoded_payload.encode("utf-8"),
            hashlib.sha256
        ).digest()

        supplied_signature = base64.urlsafe_b64decode(
            encoded_signature + "=" * (-len(encoded_signature) % 4)
        )

        if not hmac.compare_digest(
            expected_signature,
            supplied_signature
        ):
            return None

        payload_bytes = base64.urlsafe_b64decode(
            encoded_payload + "=" * (-len(encoded_payload) % 4)
        )

        payload = json.loads(payload_bytes.decode("utf-8"))

        if payload.get("exp", 0) < int(time.time()):
            return None

        if payload.get("role") != "emergency_responder":
            return None

        if payload.get("sub") != settings.RESPONDER_USERNAME:
            return None

        return payload

    except Exception:
        return None


@router.post("/responder-login")
def responder_login(credentials: LoginRequest):

    username_valid = secrets.compare_digest(
        credentials.username,
        settings.RESPONDER_USERNAME
    )

    password_valid = secrets.compare_digest(
        credentials.password,
        settings.RESPONDER_PASSWORD
    )

    if not username_valid or not password_valid:
        raise HTTPException(
            status_code=401,
            detail="Invalid administrator username or password."
        )

    token = create_token(credentials.username)

    return {
        "success": True,
        "message": "Responder login successful.",
        "access_token": token,
        "token_type": "bearer",
        "expires_in": 3600
    }


def require_responder(
    authorization: str = Header(default=None)
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Responder login required."
        )

    token = authorization[7:]
    payload = verify_token(token)

    if payload is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired responder session."
        )

    return payload

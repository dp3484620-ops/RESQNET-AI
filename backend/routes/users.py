
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import User
from backend.schemas import (
    UserCreate,
    UserUpdate,
    UserResponse
)


# ==================================================
# ROUTER CONFIGURATION
# ==================================================

router = APIRouter(
    prefix="/api/users",
    tags=["User Registration and Profiles"]
)


# ==================================================
# ALLOWED USER MODES
# ==================================================

ALLOWED_MODES = {
    "rider_driver",
    "bystander",
    "remote_reporter"
}


# ==================================================
# REGISTER A NEW USER
# ==================================================

@router.post("/", response_model=UserResponse)
def register_user(
    user_data: UserCreate,
    db: Session = Depends(get_db)
):

    # Validate user mode
    if user_data.user_mode not in ALLOWED_MODES:

        raise HTTPException(
            status_code=400,
            detail="Invalid user mode or unauthorised registration."
        )


    # Check whether email is already registered
    if user_data.email:

        existing_user = db.query(User).filter(
            User.email == user_data.email
        ).first()


        if existing_user:

            raise HTTPException(
                status_code=409,
                detail="This email is already registered."
            )


    # Create new user
    new_user = User(

        full_name=user_data.full_name,

        phone_number=user_data.phone_number,

        email=user_data.email,

        user_mode=user_data.user_mode,

        vehicle_type=user_data.vehicle_type,

        vehicle_number=user_data.vehicle_number,

        emergency_contact_name=user_data.emergency_contact_name,

        emergency_contact_phone=user_data.emergency_contact_phone

    )


    db.add(new_user)

    db.commit()

    db.refresh(new_user)


    return new_user


# ==================================================
# GET ALL REGISTERED USERS
# ==================================================

@router.get("/", response_model=list[UserResponse])
def get_all_users(
    db: Session = Depends(get_db)
):

    users = db.query(User).order_by(
        User.id.desc()
    ).all()


    return users


# ==================================================
# GET USER BY ID
# ==================================================

@router.get("/{user_id}", response_model=UserResponse)
def get_user(
    user_id: int,
    db: Session = Depends(get_db)
):

    user = db.query(User).filter(
        User.id == user_id
    ).first()


    if user is None:

        raise HTTPException(
            status_code=404,
            detail="User not found."
        )


    return user


# ==================================================
# UPDATE EXISTING USER PROFILE
# ==================================================

@router.patch("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    user_data: UserUpdate,
    db: Session = Depends(get_db)
):

    # Find existing user
    user = db.query(User).filter(
        User.id == user_id
    ).first()


    if user is None:

        raise HTTPException(
            status_code=404,
            detail="User not found."
        )


    # Get only the fields sent by the frontend
    update_data = user_data.model_dump(
        exclude_unset=True
    )


    # Check email uniqueness if email is being changed
    if "email" in update_data and update_data["email"]:

        existing_user = db.query(User).filter(
            User.email == update_data["email"],
            User.id != user_id
        ).first()


        if existing_user:

            raise HTTPException(
                status_code=409,
                detail="This email is already registered to another user."
            )


    # Update the supplied fields
    for field, value in update_data.items():

        setattr(user, field, value)


    db.commit()

    db.refresh(user)


    return user

import os
import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from webauthn import generate_registration_options, options_to_json
from webauthn.helpers.bytes_to_base64url import bytes_to_base64url
from webauthn.helpers.structs import (
    AuthenticatorSelectionCriteria,
    UserVerificationRequirement,
    AuthenticatorAttachment,
    ResidentKeyRequirement,
    AttestationConveyancePreference,
)
from ..db import get_user_by_username, store_challenge

router = APIRouter()

RP_ID = os.getenv("RP_ID", "localhost")
RP_NAME = "Privacy-Preserving App"


class RegisterOptionsRequest(BaseModel):
    username: str


@router.post("/auth/register-options")
async def get_register_options(req: RegisterOptionsRequest):
    username = req.username
    user_data = get_user_by_username(username)
    if user_data:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    user_id = os.urandom(32)
    
    options = generate_registration_options(
        rp_id=RP_ID,
        rp_name=RP_NAME,
        user_id=user_id,
        user_name=username,
        user_display_name=username,
        attestation=AttestationConveyancePreference.NONE,
        authenticator_selection=AuthenticatorSelectionCriteria(
            authenticator_attachment=AuthenticatorAttachment.PLATFORM,
            resident_key=ResidentKeyRequirement.REQUIRED,
            user_verification=UserVerificationRequirement.PREFERRED,
        ),
    )
    
    store_challenge(username, bytes_to_base64url(options.challenge), "registration")
    
    options_json = options_to_json(options)
    return json.loads(options_json)

import os
import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from webauthn import generate_authentication_options, options_to_json
from webauthn.helpers.bytes_to_base64url import bytes_to_base64url
from webauthn.helpers.base64url_to_bytes import base64url_to_bytes
from webauthn.helpers.structs import (
    PublicKeyCredentialDescriptor,
    PublicKeyCredentialType,
)
from ..db import get_user_by_username, get_credentials_by_user, store_challenge

router = APIRouter()

RP_ID = os.getenv("RP_ID", "localhost")


class LoginOptionsRequest(BaseModel):
    username: str


@router.post("/auth/login-options")
async def get_login_options(req: LoginOptionsRequest):
    username = req.username
    user_data = get_user_by_username(username)
    if not user_data:
        raise HTTPException(status_code=404, detail="User not found")
    
    credentials = get_credentials_by_user(user_data["id"])
    if not credentials:
        raise HTTPException(status_code=400, detail="No credentials registered")
    
    # Convert credential_id from base64url back to bytes for webauthn
    allow_credentials = [
        PublicKeyCredentialDescriptor(
        type=PublicKeyCredentialType.PUBLIC_KEY,  
        id=base64url_to_bytes(cred["credential_id"])
)
        for cred in credentials
    ]
    
    options = generate_authentication_options(
        rp_id=RP_ID,
        allow_credentials=allow_credentials,
    )
    
    store_challenge(username, bytes_to_base64url(options.challenge), "authentication")
    
    options_json = options_to_json(options)
    return json.loads(options_json)

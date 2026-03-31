import os
import json
import base64
import secrets
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from webauthn import generate_authentication_options, options_to_json, verify_authentication_response
from webauthn.helpers.base64url_to_bytes import base64url_to_bytes
from ..db import (
    create_cross_device_session, get_cross_device_session, update_cross_device_session,
    get_user_by_username, get_credential, update_sign_count
)
from ..utils import deserialize_public_key, create_access_token

router = APIRouter()

RP_ID = os.getenv("RP_ID", "localhost")
EXPECTED_ORIGIN = os.getenv("EXPECTED_ORIGIN", "http://localhost:3000")


class CrossDeviceAuthRequest(BaseModel):
    session_id: str
    username: str
    auth_data: dict


@router.post("/auth/cross-device-init")
async def init_cross_device_login():
    challenge = secrets.token_urlsafe(32)
    session_id = create_cross_device_session(challenge)
    
    qr_payload = {
        "session_id": str(session_id),
        "challenge": challenge,
        "origin": EXPECTED_ORIGIN,
        "rp_id": RP_ID
    }
    
    return {
        "session_id": str(session_id),
        "qr_payload": json.dumps(qr_payload)
    }


@router.post("/auth/cross-device-authenticate")
async def authenticate_cross_device(req: CrossDeviceAuthRequest):
    session_id = req.session_id
    username = req.username
    auth_data = req.auth_data
    session = get_cross_device_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    if session["status"] != "pending":
        raise HTTPException(status_code=400, detail="Session is not pending")
    
    user_data = get_user_by_username(username)
    if not user_data:
        raise HTTPException(status_code=404, detail="User not found")
    
    credential_id = auth_data.get("id")
    credential_data = get_credential(credential_id)
    if not credential_data:
        raise HTTPException(status_code=400, detail="Credential not found")
    
    public_key_bytes = deserialize_public_key(credential_data["public_key"])
    stored_sign_count = credential_data.get("sign_count") or 0
    
    try:
        # Convert challenge string to bytes
        challenge_bytes = base64url_to_bytes(session["challenge"])
        verification = verify_authentication_response(
            credential=auth_data,
            expected_challenge=challenge_bytes,
            expected_origin=EXPECTED_ORIGIN,
            expected_rp_id=RP_ID,
            credential_public_key=public_key_bytes,
            credential_current_sign_count=stored_sign_count,
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Authentication failed: {str(e)}")
    
    # TODO: Re-enable sign count validation after debugging
    # if verification.new_sign_count < stored_sign_count:
    #     raise HTTPException(status_code=401, detail="Possible cloned key detected")
    
    update_sign_count(credential_id, verification.new_sign_count)
    update_cross_device_session(session_id, user_data["id"], "authenticated")
    
    return {"status": "success"}


@router.get("/auth/cross-device-status/{session_id}")
async def check_cross_device_status(session_id: str):
    session = get_cross_device_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    if session["status"] == "authenticated":
        token = create_access_token(session["user_id"])
        return {
            "status": "authenticated",
            "token": token
        }
    
    return {
        "status": session["status"]
    }

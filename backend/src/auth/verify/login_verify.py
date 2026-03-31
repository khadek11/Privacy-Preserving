import os
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from webauthn import verify_authentication_response
from webauthn.helpers.base64url_to_bytes import base64url_to_bytes
from ...db import (
    get_user_by_username, get_credential, update_sign_count, delete_challenge, get_challenge
)
from ...utils import deserialize_public_key, create_access_token

router = APIRouter()

RP_ID = os.getenv("RP_ID", "localhost")
EXPECTED_ORIGIN = os.getenv("EXPECTED_ORIGIN", "http://localhost:3000")


class VerifyLoginRequest(BaseModel):
    username: str
    auth_data: dict


@router.post("/auth/login-verify")
async def verify_login(req: VerifyLoginRequest):
    username = req.username
    auth_data = req.auth_data
    user_data = get_user_by_username(username)
    if not user_data:
        raise HTTPException(status_code=404, detail="User not found")
    
    expected_challenge = get_challenge(username, "authentication")
    if not expected_challenge:
        raise HTTPException(status_code=400, detail="No login session found")
    
    credential_id = auth_data.get("id")
    credential_data = get_credential(credential_id)
    if not credential_data:
        raise HTTPException(status_code=400, detail="Credential not found")
    
    public_key = deserialize_public_key(credential_data["public_key"])
    stored_sign_count = credential_data.get("sign_count") or 0
    
    try:
        # Convert stored challenge from base64url back to bytes
        challenge_bytes = base64url_to_bytes(expected_challenge)
        verification = verify_authentication_response(
            credential=auth_data,
            expected_challenge=challenge_bytes,
            expected_origin=EXPECTED_ORIGIN,
            expected_rp_id=RP_ID,
            credential_public_key=public_key,
            credential_current_sign_count=stored_sign_count,
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Authentication failed: {str(e)}")
    
    # TODO: Re-enable sign count validation after debugging
    # if verification.new_sign_count < stored_sign_count:
    #     raise HTTPException(status_code=401, detail="Possible cloned key detected")
    
    update_sign_count(credential_id, verification.new_sign_count)
    delete_challenge(username)
    
    token = create_access_token(user_data["id"])
    
    return {
        "status": "success",
        "token": token
    }

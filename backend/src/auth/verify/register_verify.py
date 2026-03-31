import os
import base64
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from webauthn import verify_registration_response
from webauthn.helpers import bytes_to_base64url
from webauthn.helpers.base64url_to_bytes import base64url_to_bytes
from ...db import (
    get_challenge, create_user, store_credential, store_recovery_codes,
    delete_challenge
)
from ...utils import generate_recovery_codes, serialize_public_key, create_access_token

router = APIRouter()

RP_ID = os.getenv("RP_ID", "localhost")
EXPECTED_ORIGIN = os.getenv("EXPECTED_ORIGIN", "http://localhost:3000")


class VerifyRegistrationRequest(BaseModel):
    username: str
    registration_data: dict


@router.post("/auth/register-verify")
async def verify_registration(req: VerifyRegistrationRequest):
    username = req.username
    registration_data = req.registration_data
    stored_challenge = get_challenge(username, "registration")
    if not stored_challenge:
        raise HTTPException(status_code=400, detail="No registration session found")
    
    try:
        # Convert stored challenge from base64url back to bytes
        challenge_bytes = base64url_to_bytes(stored_challenge)
        verification = verify_registration_response(
            credential=registration_data,
            expected_challenge=challenge_bytes,
            expected_origin=EXPECTED_ORIGIN,
            expected_rp_id=RP_ID
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Registration failed: {str(e)}")
    
    user_id = create_user(username)
    
    credential_id_b64 = bytes_to_base64url(verification.credential_id)
    public_key_b64 = serialize_public_key(verification.credential_public_key)
    
    store_credential(
        user_id=user_id,
        credential_id=credential_id_b64,
        public_key=public_key_b64,
        transports=registration_data.get("response", {}).get("transports", [])
    )
    
    plaintext_codes, code_hashes = generate_recovery_codes(10)
    store_recovery_codes(user_id, code_hashes)
    
    delete_challenge(username)
    
    token = create_access_token(user_id)
    
    return {
        "status": "success",
        "token": token,
        "recovery_codes": plaintext_codes,
        "message": "Save your recovery codes in a secure location"
    }

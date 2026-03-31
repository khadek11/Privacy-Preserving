import os
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..db import get_user_by_username, get_recovery_codes, mark_recovery_code_used, store_credential
from ..utils import verify_recovery_code, create_access_token

router = APIRouter()


class RecoverAccountRequest(BaseModel):
    username: str
    recovery_code: str


@router.post("/auth/recover-account")
async def recover_account(req: RecoverAccountRequest):
    username = req.username
    recovery_code = req.recovery_code
    user_data = get_user_by_username(username)
    if not user_data:
        raise HTTPException(status_code=404, detail="User not found")
    
    recovery_codes = get_recovery_codes(user_data["id"])
    if not recovery_codes:
        raise HTTPException(status_code=400, detail="No recovery codes available")
    
    for code in recovery_codes:
        if verify_recovery_code(recovery_code, code["code_hash"], code["salt"]):
            mark_recovery_code_used(user_data["id"], code["code_hash"])
            token = create_access_token(user_data["id"])
            return {
                "status": "success",
                "token": token,
                "message": "Register a new passkey to secure your account"
            }
    
    raise HTTPException(status_code=401, detail="Invalid recovery code")

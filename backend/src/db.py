import os
from dotenv import load_dotenv
from supabase import create_client, Client
from typing import Optional, Dict, Any, List

load_dotenv()

url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_KEY")

if not url or not key:
    raise ValueError("SUPABASE_URL and SUPABASE_KEY environment variables are required")

supabase: Client = create_client(url, key)


def create_user(username: str) -> str:
    """Create a new user profile. Returns user_id"""
    response = supabase.table("profiles").insert({
        "username": username
    }).execute()
    return response.data[0]["id"]


def get_user_by_username(username: str) -> Optional[Dict]:
    response = supabase.table("profiles").select("*").eq("username", username).execute()
    return response.data[0] if response.data else None


def get_user_by_id(user_id: str) -> Optional[Dict]:
    response = supabase.table("profiles").select("*").eq("id", user_id).execute()
    return response.data[0] if response.data else None


def store_challenge(username: str, challenge: str, challenge_type: str) -> None:
    supabase.table("challenges").insert({
        "username": username,
        "challenge": challenge,
        "challenge_type": challenge_type
    }).execute()


def get_challenge(username: str, challenge_type: str) -> Optional[str]:
    response = supabase.table("challenges").select("challenge").eq("username", username).eq("challenge_type", challenge_type).order("created_at", desc=True).limit(1).execute()
    if response.data:
        return response.data[0]["challenge"]
    return None


def delete_challenge(username: str) -> None:
    supabase.table("challenges").delete().eq("username", username).execute()


def store_credential(user_id: str, credential_id: str, public_key: str, transports: List[str] = None) -> None:
    supabase.table("credentials").insert({
        "user_id": user_id,
        "credential_id": credential_id,
        "public_key": public_key,
        "transports": transports or []
    }).execute()


def get_credential(credential_id: str) -> Optional[Dict]:
    response = supabase.table("credentials").select("*").eq("credential_id", credential_id).execute()
    return response.data[0] if response.data else None


def get_credentials_by_user(user_id: str) -> List[Dict]:
    response = supabase.table("credentials").select("*").eq("user_id", user_id).execute()
    return response.data


def update_sign_count(credential_id: str, new_sign_count: int) -> None:
    supabase.table("credentials").update({
        "sign_count": new_sign_count
    }).eq("credential_id", credential_id).execute()


def store_recovery_codes(user_id: str, code_hashes: List[tuple]) -> None:
    """code_hashes is list of (code_hash, salt) tuples"""
    data = []
    for code_hash, salt in code_hashes:
        data.append({
            "user_id": user_id,
            "code_hash": code_hash,
            "salt": salt
        })
    supabase.table("recovery_codes").insert(data).execute()


def get_recovery_codes(user_id: str) -> List[Dict]:
    response = supabase.table("recovery_codes").select("*").eq("user_id", user_id).eq("used", False).execute()
    return response.data


def mark_recovery_code_used(user_id: str, code_hash: str) -> None:
    supabase.table("recovery_codes").update({
        "used": True,
        "used_at": "now()"
    }).eq("user_id", user_id).eq("code_hash", code_hash).execute()


def create_cross_device_session(challenge: str) -> str:
    """Create session and return session_id"""
    response = supabase.table("cross_device_sessions").insert({
        "challenge": challenge
    }).execute()
    return response.data[0]["session_id"]


def get_cross_device_session(session_id: str) -> Optional[Dict]:
    response = supabase.table("cross_device_sessions").select("*").eq("session_id", session_id).execute()
    return response.data[0] if response.data else None


def update_cross_device_session(session_id: str, user_id: str, status: str) -> None:
    supabase.table("cross_device_sessions").update({
        "status": status,
        "user_id": user_id,
        "authenticated_at": "now()" if status == "authenticated" else None
    }).eq("session_id", session_id).execute()

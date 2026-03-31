import os
import hashlib
import secrets
import json
from datetime import datetime, timedelta
from typing import Dict, Any
import jwt
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.backends import default_backend
from dotenv import load_dotenv

load_dotenv()

JWT_SECRET = os.getenv("JWT_SECRET")
JWT_ALGORITHM = "HS256"
JWT_EXPIRY_HOURS = 24


def create_access_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "iat": datetime.utcnow(),
        "exp": datetime.utcnow() + timedelta(hours=JWT_EXPIRY_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def verify_token(token: str) -> Dict[str, Any]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None


def generate_recovery_codes(count: int = 10) -> tuple[list[str], list[str]]:
    """Generate recovery codes and their hashes. Return (plaintext_codes, hashes)"""
    codes = []
    hashes = []
    salt = secrets.token_hex(16)
    
    for _ in range(count):
        code = f"{secrets.token_hex(2).upper()}-{secrets.token_hex(2).upper()}-{secrets.token_hex(2).upper()}"
        codes.append(code)
        
        code_hash = hashlib.sha256((code + salt).encode()).hexdigest()
        hashes.append((code_hash, salt))
    
    return codes, hashes


def verify_recovery_code(input_code: str, stored_hash: str, salt: str) -> bool:
    computed_hash = hashlib.sha256((input_code + salt).encode()).hexdigest()
    return computed_hash == stored_hash


def serialize_public_key(public_key) -> str:
    """Convert COSE public key dict to CBOR-encoded base64url string for storage"""
    import cbor2
    from webauthn.helpers import bytes_to_base64url
    
    cbor_bytes = cbor2.dumps(public_key)
    return bytes_to_base64url(cbor_bytes)


def deserialize_public_key(public_key_b64url: str) -> dict:
    """Convert stored CBOR base64url string back to COSE key dict"""
    import cbor2
    from webauthn.helpers.base64url_to_bytes import base64url_to_bytes
    
    cbor_bytes = base64url_to_bytes(public_key_b64url)
    return cbor2.loads(cbor_bytes)

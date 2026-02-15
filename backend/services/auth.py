"""
Sheetsense - Authentication Service
JWT token management with argon2 password hashing.
"""

import os
from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import HTTPException, Security
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

SECRET_KEY = os.getenv("JWT_SECRET", "sheetsense-dev-secret-change-in-production")
ALGORITHM = "HS256"
TOKEN_EXPIRE_HOURS = int(os.getenv("TOKEN_EXPIRE_HOURS", "24"))

security = HTTPBearer()
ph = PasswordHasher()


class AuthService:
    def __init__(self, database: dict):
        self.db = database

    def hash_password(self, password: str) -> str:
        return ph.hash(password)

    def verify_password(self, password: str, hashed: str) -> bool:
        try:
            return ph.verify(hashed, password)
        except VerifyMismatchError:
            return False

    def create_token(self, email: str) -> str:
        payload = {
            "sub": email,
            "exp": datetime.now(timezone.utc) + timedelta(hours=TOKEN_EXPIRE_HOURS),
            "iat": datetime.now(timezone.utc),
        }
        return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

    def decode_token(self, token: str) -> str:
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            email: str = payload.get("sub")
            if email is None:
                raise HTTPException(status_code=401, detail="Invalid token payload")
            return email
        except jwt.ExpiredSignatureError:
            raise HTTPException(status_code=401, detail="Token has expired")
        except jwt.InvalidTokenError:
            raise HTTPException(status_code=401, detail="Invalid token")

    async def get_current_user(
        self, credentials: HTTPAuthorizationCredentials = Security(security)
    ) -> str:
        return self.decode_token(credentials.credentials)

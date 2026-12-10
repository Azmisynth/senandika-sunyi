import hashlib
import os
from hmac import compare_digest
from secrets import token_urlsafe
from datetime import UTC, datetime, timedelta
from threading import BoundedSemaphore

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import APIKeyHeader, HTTPBearer
from pwdlib import PasswordHash

from .db import connect

password_hash = PasswordHash.recommended()
dummy_hash = password_hash.hash("unused-password")
password_slots = BoundedSemaphore(2)
bearer = HTTPBearer(auto_error=False)
partner_header = APIKeyHeader(name="X-API-Key", auto_error=False)


def jwt_secret():
    secret = os.environ.get("JWT_SECRET", "")
    if len(secret.encode()) < 32:
        raise RuntimeError("JWT_SECRET must contain at least 32 bytes")
    return secret


def login(username, password):
    with connect() as db:
        user = db.execute(
            "SELECT * FROM users WHERE username = ?", (username,)
        ).fetchone()
    with password_slots:
        valid = password_hash.verify(password, user["password_hash"] if user else dummy_hash)
    if user is None or not valid:
        raise HTTPException(401, "Invalid username or password")
    now = datetime.now(UTC)
    token = jwt.encode(
        {
            "sub": str(user["id"]),
            "iat": now,
            "exp": now + timedelta(hours=1),
            "ver": user["token_version"],
        },
        jwt_secret(),
        algorithm="HS256",
    )
    return {"access_token": token, "token_type": "bearer", "role": user["role"]}


def current_user(credentials=Depends(bearer)):
    unauthorized = HTTPException(401, "Valid access token required", {"WWW-Authenticate": "Bearer"})
    if credentials is None:
        raise unauthorized
    try:
        claims = jwt.decode(
            credentials.credentials, jwt_secret(), algorithms=["HS256"],
            options={"require": ["sub", "iat", "exp"]},
        )
        user_id = int(claims["sub"])
    except (jwt.InvalidTokenError, ValueError):
        raise unauthorized from None

    with connect() as db:
        user = db.execute("SELECT id, role, token_version FROM users WHERE id = ?", (user_id,)).fetchone()
    if user is None or claims.get("ver", 0) != user["token_version"]:
        raise unauthorized
    return user


def recovery_digest(code):
    return hashlib.sha256(code.encode()).hexdigest()


def register_visitor(username, password):
    with password_slots:
        digest = password_hash.hash(password)
    code = token_urlsafe(24)
    with connect(write=True) as db:
        result = db.execute(
            """INSERT INTO users (username, password_hash, role, recovery_hash)
               VALUES (?, ?, 'visitor', ?) ON CONFLICT(username) DO NOTHING""",
            (username, digest, recovery_digest(code)),
        )
        if result.rowcount != 1:
            raise HTTPException(409, "That username is already taken.")
    return code


def reset_visitor_password(username, code, password):
    invalid = HTTPException(400, "Invalid username or recovery code.")
    supplied = recovery_digest(code)
    with connect() as db:
        user = db.execute(
            "SELECT id, recovery_hash FROM users WHERE username = ? AND role = 'visitor'",
            (username,),
        ).fetchone()
    if not user or not compare_digest(user["recovery_hash"] or "", supplied):
        raise invalid

    with password_slots:
        digest = password_hash.hash(password)
    next_code = token_urlsafe(24)
    with connect(write=True) as db:
        result = db.execute(
            """UPDATE users SET password_hash = ?, recovery_hash = ?, token_version = token_version + 1
               WHERE id = ? AND role = 'visitor' AND recovery_hash = ?""",
            (digest, recovery_digest(next_code), user["id"], supplied),
        )
        if result.rowcount != 1:
            raise invalid
    return next_code


def issue_recovery_code(user_id, password):
    unauthorized = HTTPException(400, "Current password is incorrect.")
    with connect() as db:
        user = db.execute(
            "SELECT password_hash, token_version FROM users WHERE id = ? AND role = 'visitor'",
            (user_id,),
        ).fetchone()
    if not user:
        raise unauthorized
    with password_slots:
        valid = password_hash.verify(password, user["password_hash"])
    if not valid:
        raise unauthorized
    code = token_urlsafe(24)
    with connect(write=True) as db:
        result = db.execute(
            """UPDATE users SET recovery_hash = ?
               WHERE id = ? AND role = 'visitor' AND token_version = ?""",
            (recovery_digest(code), user_id, user["token_version"]),
        )
        if result.rowcount != 1:
            raise unauthorized
    return code


def require_role(role):
    def check(user=Depends(current_user)):
        if user["role"] != role:
            raise HTTPException(403, "This action requires the " + role + " role")
        return user

    return check


def require_partner(key=Depends(partner_header)):
    if not key or len(key) > 128:
        raise HTTPException(401, "Valid X-API-Key required")
    digest = hashlib.sha256(key.encode()).hexdigest()
    with connect() as db:
        partner = db.execute(
            "SELECT name FROM partner_keys WHERE key_hash = ?", (digest,)
        ).fetchone()
    if partner is None:
        raise HTTPException(401, "Valid X-API-Key required")

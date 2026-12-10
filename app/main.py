from contextlib import asynccontextmanager
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, StringConstraints

from . import catalog, feedback
from .auth import issue_recovery_code, jwt_secret, login, register_visitor, require_role, reset_visitor_password
from .db import connect, init_db


@asynccontextmanager
async def lifespan(app):
    jwt_secret()
    init_db()
    yield


app = FastAPI(
    title="Senandika Sunyi",
    description="Curated destinations and visitor feedback in Bali.",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url=None,
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)


# Expo development serves the browser preview on the local machine.
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^http://(127\.0\.0\.1|localhost)(:[0-9]{1,5})?$",
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


class LoginInput(BaseModel):
    username: Annotated[str, StringConstraints(min_length=3, max_length=64)]
    password: Annotated[str, StringConstraints(min_length=1, max_length=128)]


class RegisterInput(BaseModel):
    username: Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=64,
                                               pattern=r"^[A-Za-z0-9_.-]+$")]
    password: Annotated[str, StringConstraints(min_length=12, max_length=128)]


class ResetInput(BaseModel):
    username: Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=64)]
    recovery_code: Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^[A-Za-z0-9_-]{32}$")]
    password: Annotated[str, StringConstraints(min_length=12, max_length=128)]


class CurrentPassword(BaseModel):
    password: Annotated[str, StringConstraints(min_length=1, max_length=128)]


class RecoveryCode(BaseModel):
    recovery_code: str


class Token(BaseModel):
    access_token: str
    token_type: Literal["bearer"]
    role: Literal["visitor", "curator", "reviewer"]


@app.get("/api/health", tags=["Service"])
def health():
    with connect() as db:
        db.execute("SELECT 1 FROM destinations LIMIT 1")
    return {"status": "ok"}


@app.post("/api/auth/login", response_model=Token, tags=["Service"])
def sign_in(data: LoginInput, response: Response):
    response.headers["Cache-Control"] = "no-store"
    return login(data.username, data.password)


@app.post("/api/auth/register", response_model=RecoveryCode, status_code=201, tags=["Accounts"])
def register(data: RegisterInput, response: Response):
    response.headers["Cache-Control"] = "no-store"
    return {"recovery_code": register_visitor(data.username, data.password)}


@app.post("/api/auth/reset-password", response_model=RecoveryCode, tags=["Accounts"])
def reset_password(data: ResetInput, response: Response):
    response.headers["Cache-Control"] = "no-store"
    return {"recovery_code": reset_visitor_password(data.username, data.recovery_code, data.password)}


@app.post("/api/auth/recovery-code", response_model=RecoveryCode, tags=["Accounts"])
def replace_recovery_code(data: CurrentPassword, response: Response, user=Depends(require_role("visitor"))):
    response.headers["Cache-Control"] = "no-store"
    return {"recovery_code": issue_recovery_code(user["id"], data.password)}


app.include_router(catalog.router, prefix="/api")
app.include_router(feedback.router, prefix="/api")

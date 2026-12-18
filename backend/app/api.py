"""Every endpoint. Each one: read input, call db.py or the engine, return a model."""

import psycopg
from fastapi import APIRouter, HTTPException

from app import db
from app.auth import CurrentUser, check_password, create_token, hash_password
from app.config import get_settings
from app.engine.facts import split_claims
from app.models import (
    BillingOut,
    CheckIn,
    CheckOut,
    ClaimOut,
    LoginIn,
    RegisterIn,
    SourceOut,
    TipOut,
    TokenOut,
    UserOut,
)

router = APIRouter()


@router.get("/health")
def health() -> dict:
    return {"ok": True, "pack_date": get_settings().pack_date}


# Auth


@router.post("/auth/register", response_model=TokenOut, status_code=201)
def register(body: RegisterIn):
    try:
        user_id = db.create_user(body.email, hash_password(body.password), body.display_name)
    except psycopg.errors.UniqueViolation:
        raise HTTPException(409, "Email already registered") from None
    return {"token": create_token(user_id), "user": db.user_by_id(user_id)}


@router.post("/auth/login", response_model=TokenOut)
def login(body: LoginIn):
    user = db.user_by_email(body.email)
    if user is None or not check_password(body.password, user["password_hash"]):
        raise HTTPException(401, "Wrong email or password")
    return {"token": create_token(user["id"]), "user": user}


@router.get("/auth/me", response_model=UserOut)
def me(user: CurrentUser):
    return user


# Reference data


@router.get("/api/sources", response_model=list[SourceOut])
def sources(_: CurrentUser):
    return db.sources()


@router.get("/api/tips", response_model=list[TipOut])
def tips(_: CurrentUser):
    return db.tips()


@router.get("/api/billing", response_model=BillingOut)
def billing(user: CurrentUser):
    return db.billing(user["org_id"])


# Checks


@router.post("/api/checks", response_model=CheckOut)
def create_check(body: CheckIn, _: CurrentUser):
    """
    Shell: splits the text into claims, but matching is not built yet. Every claim comes back
    as "no evidence, needs review", in the final JSON shape, so the frontend can build on it.
    """
    claims = [
        ClaimOut(claim=c, verdict="no_evidence", reasons=["Matching not built yet"], evidence=[])
        for c in split_claims(body.text)
    ]
    return CheckOut(
        id=None,
        status="done",
        verdict="no_evidence",
        needs_review=True,
        review_reason="Matching engine not built yet",
        claims=claims,
    )

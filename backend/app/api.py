"""Every endpoint. Each one: read input, call db.py or the engine, return a model."""

from datetime import UTC, datetime
from io import BytesIO
from pathlib import Path
from typing import Annotated
from uuid import uuid4

import psycopg
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

from app import db
from app.auth import CurrentUser, UserOrGuest, check_password, create_token, hash_password
from app.config import get_settings
from app.engine.check import check_image
from app.engine.facts import split_claims
from app.models import (
    BillingOut,
    CheckOut,
    ClaimOut,
    ImageFindingOut,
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


MAX_IMAGE_BYTES = 10 * 1024 * 1024
IMAGE_SUFFIX = {"PNG": ".png", "JPEG": ".jpg", "WEBP": ".webp", "GIF": ".gif"}


@router.post("/api/checks", response_model=CheckOut)
def create_check(
    _: UserOrGuest,
    text: Annotated[str | None, Form()] = None,
    image: Annotated[UploadFile | None, File()] = None,
    image_url: Annotated[str | None, Form()] = None,
    page_url: Annotated[str | None, Form()] = None,  # saved once checks are stored
):
    """
    Text and/or an uploaded image. The image goes through OCR, source detection and the pixel
    diff. Claim matching is not built yet: every claim comes back as "no evidence, needs
    review", in the final JSON shape.
    """
    text = (text or "").strip() or None
    if image_url and image is None:
        # Fetching a URL the browser gave us means the server loads any address it is told to;
        # that needs an allow-list first. The web app uploads the file instead.
        raise HTTPException(422, "Checking an image by its web address is not supported yet")
    if text is None and image is None:
        raise HTTPException(422, "Send text, an image, or both")

    s = get_settings()
    claims = [_unmatched(c) for c in split_claims(text)] if text else []
    findings: list[ImageFindingOut] = []
    reasons = ["Matching engine not built yet"]
    transcript = image_link = None

    if image is not None:
        saved = _save_upload(image, s.storage_dir / "uploads")
        image_link = f"{s.public_url}/files/uploads/{saved.name}"
        publishers, sources = db.reference()
        result = check_image(
            saved, publishers, sources, s.pack_dir, s.storage_dir / "overlays" / saved.name
        )
        transcript = result.transcript
        claims += [_unmatched(c) for sentence in result.text.claims for c in split_claims(sentence)]
        for f in result.findings:
            overlay = f.overlay and f"{s.public_url}/files/overlays/{f.overlay.name}"
            findings.append(ImageFindingOut(kind=f.kind, detail=f.detail, overlay_url=overlay))
        if result.findings:
            reasons.insert(0, "The screenshot differs from the published page")
        if result.skipped:
            reasons.append(f"Pixel diff skipped: {result.skipped}")

    return CheckOut(
        id=None,
        created_at=datetime.now(UTC),
        status="done",
        input_text=text,
        image_url=image_link,
        verdict="no_evidence",
        needs_review=True,
        review_reason="; ".join(reasons),
        transcript=transcript,
        claims=claims,
        image_findings=findings,
    )


def _unmatched(claim: str) -> ClaimOut:
    return ClaimOut(
        claim=claim, verdict="no_evidence", reasons=["Matching not built yet"], evidence=[]
    )


def _save_upload(upload: UploadFile, folder: Path) -> Path:
    """Store an uploaded image under a random name. Only real images, at most 10 MB."""
    data = upload.file.read(MAX_IMAGE_BYTES + 1)
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(413, "Image is larger than 10 MB")
    try:
        with Image.open(BytesIO(data)) as img:
            img.verify()
            kind = img.format
    except (UnidentifiedImageError, OSError, SyntaxError):
        raise HTTPException(422, "That file is not an image") from None
    if kind not in IMAGE_SUFFIX:
        raise HTTPException(422, f"Image type {kind} is not supported (PNG, JPEG, WEBP, GIF)")
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / f"{uuid4().hex}{IMAGE_SUFFIX[kind]}"
    path.write_bytes(data)
    return path

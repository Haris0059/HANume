"""Every endpoint. Each one: read input, call db.py or the engine, return a model."""

import json
from io import BytesIO
from pathlib import Path
from typing import Annotated
from uuid import uuid4

import anthropic
import psycopg
from fastapi import APIRouter, File, Form, Header, HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

from app import db
from app.auth import CurrentUser, UserOrGuest, check_password, create_token, hash_password
from app.config import get_settings
from app.engine.ai import Ai
from app.engine.check import check_claims, check_image, claims_to_check
from app.engine.check import image_reasons as check_reasons
from app.engine.match import Index
from app.engine.post import Post, post_flags
from app.engine.verdict import ClaimVerdict, overall
from app.models import (
    CheckOut,
    ChoosePlanIn,
    ClaimOut,
    EvidenceOut,
    ImageFindingOut,
    LoginIn,
    PlanOut,
    RegisterIn,
    ReviewIn,
    ReviewOut,
    SourceOut,
    SourceRefOut,
    TipOut,
    TokenOut,
    UsageOut,
    UserOut,
)

router = APIRouter()


@router.get("/health")
def health() -> dict:
    return {"ok": True, "pack_date": get_settings().pack_date}


# Auth


def _with_usage(user: dict) -> dict:
    """The User the frontend expects: account + plan + checks used in the current period."""
    return {**user, **db.usage(user["plan_id"], user["org_id"], None)}


@router.post("/auth/register", response_model=TokenOut, status_code=201)
def register(body: RegisterIn):
    name = body.display_name or body.email.split("@")[0]
    try:
        user_id = db.create_user(body.email, hash_password(body.password), name)
    except psycopg.errors.UniqueViolation:
        raise HTTPException(409, "Email already registered") from None
    return {"token": create_token(user_id), "user": _with_usage(db.user_by_id(user_id))}


@router.post("/auth/login", response_model=TokenOut)
def login(body: LoginIn):
    user = db.user_by_email(body.email)
    if user is None or not check_password(body.password, user["password_hash"]):
        raise HTTPException(401, "Wrong email or password")
    return {"token": create_token(user["id"]), "user": _with_usage(user)}


@router.get("/auth/me", response_model=UserOut)
def me(user: CurrentUser):
    return _with_usage(user)


# Reference data


@router.get("/api/sources", response_model=list[SourceOut])
def sources(_: CurrentUser):
    return db.sources()


@router.get("/api/tips", response_model=list[TipOut])
def tips(_: CurrentUser):
    return db.tips()


# Plans and usage

GuestId = Annotated[str | None, Header(alias="X-Guest-Id", max_length=64)]


@router.get("/api/plans", response_model=list[PlanOut])
def plans():
    return [{**p, "id": p["plan_id"]} for p in db.plans()]


@router.get("/api/usage", response_model=UsageOut)
def usage(user: UserOrGuest, guest_id: GuestId = None):
    if user is not None:
        return db.usage(user["plan_id"], user["org_id"], None)
    if not guest_id:
        raise HTTPException(401, "Log in or send X-Guest-Id")
    return db.usage("free", None, guest_id)


# Enterprise (yearly contract, 11+ seats) and Education are set up by us, not switched in the app.
INVOICE_PLANS = {"enterprise", "school"}


@router.post("/api/billing/plan", response_model=UserOut)
def choose_plan(body: ChoosePlanIn, user: CurrentUser):
    """No real payment in the hackathon: the plan just switches."""
    plan = db.plan(body.plan)
    if plan is None:
        raise HTTPException(422, f"Unknown plan: {body.plan}")
    if plan["plan_id"] in INVOICE_PLANS:
        raise HTTPException(
            422, f"The {plan['name']} plan is sold by invoice: contact us to set it up"
        )
    db.set_plan(user, plan["plan_id"], plan["has_review_queue"])
    return _with_usage(db.user_by_id(user["id"]))


def _check_limit(user: dict | None, guest_id: str | None, has_image: bool) -> None:
    """402 when the plan's checks (or image checks) for this period are used up."""
    plan_id = user["plan_id"] if user else "free"
    u = db.usage(plan_id, user["org_id"] if user else None, guest_id)
    when = "today" if u["period"] == "day" else "this month"
    name = db.plan(plan_id)["name"]
    more = (
        " Pick a bigger plan for more." if user else " Create an account and pick a plan for more."
    )
    if u["checks_limit"] is not None and u["checks_used"] >= u["checks_limit"]:
        raise HTTPException(
            402, f"You have used all {u['checks_limit']} checks of the {name} plan {when}.{more}"
        )
    images_full = u["image_checks_limit"] is not None and (
        u["image_checks_used"] >= u["image_checks_limit"]
    )
    if has_image and images_full:
        raise HTTPException(
            402,
            f"You have used all {u['image_checks_limit']} image checks of the {name} plan "
            f"{when}.{more}",
        )


# Checks

MAX_IMAGE_BYTES = 10 * 1024 * 1024
IMAGE_SUFFIX = {"PNG": ".png", "JPEG": ".jpg", "WEBP": ".webp", "GIF": ".gif"}
REVIEWER_ROLES = {"reviewer", "admin"}


@router.post("/api/checks", response_model=CheckOut)
def create_check(
    user: UserOrGuest,
    guest_id: GuestId = None,
    text: Annotated[str | None, Form()] = None,
    image: Annotated[UploadFile | None, File()] = None,
    image_url: Annotated[str | None, Form()] = None,
    page_url: Annotated[str | None, Form()] = None,
    post: Annotated[str | None, Form()] = None,
):
    """
    Text and/or an uploaded image, from a logged-in user or a guest (Free plan). The image goes
    through OCR, source detection and the pixel diff; the claims through the matching engine
    (rules first, the AI only for what they leave open, when an API key is set).
    """
    text = (text or "").strip() or None
    post_details = _post(post)
    if image_url and image is None:
        # Fetching a URL the browser gave us means the server loads any address it is told to;
        # that needs an allow-list first. The web app uploads the file instead.
        raise HTTPException(422, "Checking an image by its web address is not supported yet")
    if text is None and image is None:
        raise HTTPException(422, "Send text, an image, or both")
    if user is None and not guest_id:
        raise HTTPException(401, "Log in or send X-Guest-Id")
    _check_limit(user, guest_id, image is not None)

    s = get_settings()
    publishers, sources = db.reference()
    findings: list[dict] = []
    image_reasons: list[str] = []
    transcript = image_path = ocr_confidence = image_text = None

    if image is not None:
        saved = _save_upload(image, s.storage_dir / "uploads")
        image_path = f"uploads/{saved.name}"
        result = check_image(
            saved, publishers, sources, s.pack_dir, s.storage_dir / "overlays" / saved.name
        )
        transcript = result.transcript
        ocr_confidence = result.text.ocr_confidence
        image_text = result.text
        for f in result.findings:
            findings.append(
                {
                    "kind": f.kind,
                    "detail": f.detail,
                    "source_id": f.source_id,
                    "regions": [
                        {"x": r.x, "y": r.y, "w": r.w, "h": r.h, "words": r.words, "moved": r.moved}
                        for r in f.regions
                    ],
                    "overlay_path": f.overlay and f"overlays/{f.overlay.name}",
                }
            )
        image_reasons = check_reasons(result)

    ai = Ai(anthropic.Anthropic(api_key=s.anthropic_api_key)) if s.anthropic_api_key else None
    claims = check_claims(
        claims_to_check(text, image_text),
        Index(publishers, sources),
        # "Last night" in a post means the night before it was posted.
        post_details.posted_at.date() if post_details and post_details.posted_at else s.pack_date,
        ai.ask if ai else None,
    )
    result_all = overall(claims, post_flags(post_details) + image_reasons)

    check_id = db.save_check(
        {
            "org_id": user["org_id"] if user else None,
            "user_id": user["id"] if user else None,
            "guest_id": None if user else guest_id,
            "origin": "extension" if page_url else "web",
            "input_text": text,
            "image_path": image_path,
            "page_url": page_url,
            "post": json.loads(post) if post_details else None,
            "transcript": transcript,
            "ocr_confidence": ocr_confidence,
            "verdict": result_all.verdict,
            "needs_review": result_all.needs_review,
            "review_reason": result_all.review_reason,
        },
        [_claim_row(c) for c in claims],
        findings,
        [vars(call) for call in ai.calls] if ai else [],
    )
    return _check_out(db.check_by_id(check_id))


@router.get("/api/checks", response_model=list[CheckOut])
def list_checks(user: CurrentUser, needs_review: bool = False):
    """Your own checks, or with needs_review=true the review queue of your organisation."""
    if needs_review:
        rows = db.review_queue(user["org_id"]) if user["role"] in REVIEWER_ROLES else []
    else:
        rows = db.user_checks(user["id"])
    return [_check_out(r) for r in rows]


@router.get("/api/checks/{check_id}", response_model=CheckOut)
def get_check(check_id: int, user: CurrentUser):
    return _check_out(_visible_check(check_id, user))


@router.post("/api/checks/{check_id}/review", response_model=CheckOut)
def review_check(check_id: int, body: ReviewIn, user: CurrentUser):
    if user["role"] not in REVIEWER_ROLES:
        raise HTTPException(403, "Only reviewers can review checks")
    _visible_check(check_id, user)
    note = body.note.strip()
    if body.decision == "change_verdict" and not note:
        raise HTTPException(422, "Say in the note what the verdict should be and why")
    db.add_review(check_id, user["id"], body.decision, note)
    return _check_out(db.check_by_id(check_id))


def _visible_check(check_id: int, user: dict) -> dict:
    """Your own check, or any check of your organisation if you are a reviewer. Else 404."""
    row = db.check_by_id(check_id)
    mine = row is not None and row["user_id"] == user["id"]
    reviewer = (
        row is not None and user["role"] in REVIEWER_ROLES and row["org_id"] == user["org_id"]
    )
    if not (mine or reviewer):
        raise HTTPException(404, "Check not found")
    return row


def _file_url(path: str | None) -> str | None:
    return path and f"{get_settings().public_url}/files/{path}"


def _check_out(row: dict) -> CheckOut:
    review = None
    if row["decision"]:
        review = ReviewOut(
            decision=row["decision"],
            note=row["note"],
            reviewer_email=row["reviewer_email"],
            created_at=row["reviewed_at"],
        )
    return CheckOut(
        id=row["id"],
        created_at=row["created_at"],
        status=row["status"],
        input_text=row["input_text"],
        image_url=_file_url(row["image_path"]),
        verdict=row["verdict"],
        needs_review=row["needs_review"],
        review_reason=row["review_reason"],
        transcript=row["transcript"],
        claims=[
            ClaimOut(
                claim=c["claim_text"],
                verdict=c["verdict"],
                reasons=c["reasons"],
                evidence=[
                    EvidenceOut(
                        sentence_id=e["sentence_id"],
                        stance=e["stance"],
                        counted=e["counted"],
                        quote=e["quote"],
                        reason=e["reason"],
                        decided_by=e["decided_by"],
                        source=SourceRefOut(
                            source_id=e["source_id"],
                            title=e["title"],
                            publisher=e["publisher"],
                            kind=e["publisher_kind"],
                            url=e["url"],
                            published_at=e["published_at"],
                        ),
                    )
                    for e in c["evidence"]
                ],
                unclear=c["unclear"],
            )
            for c in row["claims"]
        ],
        image_findings=[
            ImageFindingOut(
                kind=f["kind"], detail=f["detail"], overlay_url=_file_url(f["overlay_path"])
            )
            for f in row["findings"]
        ],
        review=review,
    )


def _post(raw: str | None) -> Post | None:
    """The post's details as JSON: account, account_created, posted_at, source_given."""
    if not raw:
        return None
    try:
        data = json.loads(raw)
        return Post.from_dict(data if isinstance(data, dict) else None)
    except (ValueError, TypeError) as e:
        raise HTTPException(422, f"post: not valid post details ({e})") from e


def _claim_row(c: ClaimVerdict) -> dict:
    return {
        "claim": c.claim,
        "verdict": c.verdict,
        "reasons": c.reasons,
        "unclear": c.unclear,
        "evidence": [vars(e) for e in c.evidence],
    }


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

"""JSON in and out of the API: the contract with the frontend."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field

# Users


class RegisterIn(BaseModel):
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=8)
    display_name: str | None = None  # the web app only asks for email + password


class LoginIn(BaseModel):
    email: str
    password: str


class UsageOut(BaseModel):
    plan: str
    period: str  # day / month: the window checks_used counts in
    checks_used: int
    checks_limit: int | None  # None = unlimited
    image_checks_used: int
    image_checks_limit: int | None  # part of checks_limit; None = no extra cap


class UserOut(UsageOut):
    id: int
    email: str
    display_name: str
    role: str  # user / reviewer / admin
    org_id: int
    org_name: str


class TokenOut(BaseModel):
    token: str
    user: UserOut


# Reference data


class SentenceOut(BaseModel):
    sentence_id: str
    text: str


class SourceOut(BaseModel):
    source_id: str
    title: str
    url: str
    published_at: date
    publisher: str
    publisher_kind: str
    counts_as_evidence: bool
    sentences: list[SentenceOut]


class TipOut(BaseModel):
    tip_id: str
    received_at: datetime
    channel: str
    submitted_by: str
    claim_text: str | None
    attachment_path: str | None


class PlanOut(BaseModel):
    id: str
    name: str
    price_eur: float
    billing_period: str  # month / year
    checks_limit: int | None
    image_checks_limit: int | None
    limit_period: str  # day / month
    reviewer_seats: int | None  # None = every member
    has_review_queue: bool
    for_who: str
    features: list[str]


class ChoosePlanIn(BaseModel):
    plan: str


# Checks


class SourceRefOut(BaseModel):
    source_id: str
    title: str
    publisher: str
    kind: str  # public body / news outlet / anonymous website
    url: str
    published_at: date


class EvidenceOut(BaseModel):
    sentence_id: str
    stance: str  # supports / contradicts
    counted: bool  # False: anonymous website, shown but not used for the verdict
    quote: str  # loaded from source_sentences by sentence_id, never written by the engine or AI
    reason: str  # "Claim says 40%, S-02#1 says 4 percent: numbers differ"
    decided_by: str  # rules / ai
    source: SourceRefOut


class ClaimOut(BaseModel):
    claim: str
    verdict: str | None
    reasons: list[str]
    evidence: list[EvidenceOut]
    unclear: str | None = None


class ImageFindingOut(BaseModel):
    kind: str  # pixel_diff / text_diff
    detail: str  # a finding ("3 regions differ ..."), never a verdict like "FAKE"
    overlay_url: str | None


class ReviewOut(BaseModel):
    decision: str
    note: str
    reviewer_email: str
    created_at: datetime


class ReviewIn(BaseModel):
    decision: Literal["confirm", "change_verdict", "send_to_reporter"]
    note: str = ""


class CheckOut(BaseModel):
    id: int
    created_at: datetime
    status: str
    input_text: str | None
    image_url: str | None
    verdict: str
    needs_review: bool
    review_reason: str | None
    transcript: str | None
    claims: list[ClaimOut]
    image_findings: list[ImageFindingOut]
    review: ReviewOut | None

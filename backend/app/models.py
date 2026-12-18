"""JSON in and out of the API: the contract with the frontend."""

from datetime import date, datetime

from pydantic import BaseModel, Field

# Users


class RegisterIn(BaseModel):
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=8)
    display_name: str = Field(min_length=1)


class LoginIn(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    display_name: str
    role: str
    org_id: int
    org_name: str
    plan_id: str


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


class BillingOut(BaseModel):
    plan_id: str
    name: str
    price_eur_month: float
    checks_per_month: int | None
    checks_this_month: int
    has_review_queue: bool


# Checks


class CheckIn(BaseModel):
    text: str = Field(min_length=1)
    page_url: str | None = None


class EvidenceOut(BaseModel):
    sentence_id: str
    stance: str  # supports / contradicts
    counted: bool
    quote: str
    source: SourceOut


class ClaimOut(BaseModel):
    claim: str
    verdict: str | None
    reasons: list[str]
    evidence: list[EvidenceOut]


class CheckOut(BaseModel):
    id: int | None  # None while checks are not saved yet
    status: str
    verdict: str | None
    needs_review: bool
    review_reason: str | None
    claims: list[ClaimOut]

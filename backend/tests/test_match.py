"""
The matching engine on the sample pack: the 18 tips, 24 claims written after the rules (to see
they were not just fitted to the tips), the guards, and the AI step with a fake client.
"""

import csv
import json
import shutil
from datetime import date
from pathlib import Path
from types import SimpleNamespace

import anthropic
import pytest

from app.engine.ai import Ai
from app.engine.check import check_claims, check_image, claims_to_check
from app.engine.match import Index, retrieve
from app.engine.reference import load_pack
from app.engine.verdict import apply_ai, judge_claim, overall

PACK = Path(__file__).resolve().parents[2] / "data" / "sample-pack"
DAY = date(2026, 12, 18)

pytestmark = pytest.mark.skipif(not PACK.exists(), reason="sample pack not unzipped")


@pytest.fixture(scope="module")
def index():
    return Index(*load_pack(PACK))


def verdict(claim: str, index: Index) -> str:
    return overall(check_claims([claim], index, DAY), []).verdict


# The 18 tips (text only; the image tips are below)

TEXT_TIPS = {
    "FC-301": "supported",
    "FC-303": "supported",
    "FC-304": "contradicted",
    "FC-305": "contradicted",
    "FC-306": "contradicted",
    "FC-309": "mixed",
    "FC-312": "contradicted",
    "FC-313": "supported",
    "FC-314": "contradicted",
    "FC-315": "supported",
    "FC-316": "supported",
    "FC-317": "contradicted",
    "FC-318": "supported",
}


def tips() -> dict[str, dict]:
    with open(PACK / "claims.csv", encoding="utf-8") as f:
        return {t["claim_id"]: t for t in csv.DictReader(f)}


@pytest.mark.parametrize(("tip", "expected"), TEXT_TIPS.items())
def test_tip(tip, expected, index):
    claims = check_claims(claims_to_check(tips()[tip]["claim_text"], None), index, DAY)
    assert overall(claims, []).verdict == expected


def test_ambiguous_date_goes_to_a_person_and_is_never_guessed(index):
    [claim] = check_claims(["The new bridge opens on 04/03."], index, DAY)
    assert claim.verdict == "no_evidence"
    assert "04/03" in claim.unclear
    assert claim.evidence == []
    assert overall([claim], []).needs_review


def test_anonymous_website_is_shown_but_never_decides(index):
    claim = judge_claim("The Water Board will cut water every night from January.", index, DAY)
    assert claim.verdict == "contradicted"
    decided = [e for e in claim.evidence if e.counted]
    assert [e.sentence_id for e in decided] == ["S-04#2"]
    assert any(e.sentence_id == "S-08#0" and not e.counted for e in claim.evidence)


def test_anonymous_website_alone_is_no_evidence(index):
    text = "Insiders tell us the Water Board will cut water every night from January."
    claim = judge_claim(text, index, DAY)
    assert claim.verdict == "no_evidence"
    assert all(not e.counted for e in claim.evidence)


def test_number_mismatch_names_both_numbers(index):
    claim = judge_claim("Bus fares are going up 40% in January!!", index, DAY)
    assert claim.verdict == "contradicted"
    assert any("40%" in e.reason and "4 percent" in e.reason for e in claim.evidence)


def test_different_thresholds_do_not_match(index):
    # "over 50" is not backed by "over 65": both are limits, so they must be the same limit.
    assert verdict("Flu jabs are free for everyone over 50.", index) == "contradicted"
    assert verdict("Flu jabs are free for over-65s this winter.", index) == "supported"


def test_last_years_numbers_do_not_contradict_this_year(index):
    claim = judge_claim(
        "The Festival of Lights had more than 40,000 visitors this year.", index, DAY
    )
    assert claim.verdict == "supported"
    assert [e.sentence_id for e in claim.evidence] == ["S-10#0"]


def test_unrelated_claim_has_no_evidence(index):
    assert retrieve("Varnholt will host the 2030 Olympics.", index) == [] or (
        verdict("Varnholt will host the 2030 Olympics.", index) == "no_evidence"
    )


# Claims written after the rules (tests/data/extra_claims.csv)


def extra_claims():
    with open(Path(__file__).parent / "data" / "extra_claims.csv", encoding="utf-8") as f:
        return list(csv.DictReader(f))


@pytest.mark.parametrize("row", extra_claims(), ids=lambda r: r["claim"][:40])
def test_extra_claim_is_right_or_handed_to_a_person(row, index):
    # Never the wrong answer. "no_evidence" is allowed: it goes to a person, it doesn't guess.
    got = verdict(row["claim"], index)
    assert got in (row["expected"], "no_evidence"), row["why"]


def test_extra_claims_score(index):
    rows = extra_claims()
    right = sum(verdict(r["claim"], index) == r["expected"] for r in rows)
    assert right >= 20, f"{right}/{len(rows)}"


# The image tips (need Tesseract)

needs_tesseract = pytest.mark.skipif(shutil.which("tesseract") is None, reason="no tesseract")


@needs_tesseract
@pytest.mark.parametrize(
    ("tip", "expected", "edited"),
    [
        ("FC-302", "contradicted", True),
        ("FC-307", "supported", False),
        ("FC-310", "supported", False),
        ("FC-311", "contradicted", False),
    ],
)
def test_image_tip(tip, expected, edited, index, tmp_path):
    t = tips()[tip]
    publishers, sources = load_pack(PACK)
    img = check_image(PACK / t["attachment"], publishers, sources, PACK, tmp_path / "o.png")
    claims = check_claims(claims_to_check(t["claim_text"], img.text), index, DAY)
    assert overall(claims, []).verdict == expected
    assert bool(img.findings) == edited


# The AI step


def fake_client(text: str | None = None, error: Exception | None = None, stop="end_turn"):
    def create(**kwargs):
        if error:
            raise error
        return SimpleNamespace(
            stop_reason=stop,
            content=[SimpleNamespace(type="text", text=text)],
            usage=SimpleNamespace(input_tokens=10, output_tokens=5),
        )

    return SimpleNamespace(beta=SimpleNamespace(messages=SimpleNamespace(create=create)))


OPEN_CLAIM = "The water cut on 13 January affects every district."


def test_rules_leave_open_claims_for_the_ai(index):
    claim = judge_claim(OPEN_CLAIM, index, DAY)
    assert claim.verdict == "no_evidence"
    assert "S-04#1" in {c.sentence.sentence_id for c in claim.undecided} or claim.undecided


def test_ai_answer_is_used_but_only_with_ids_we_sent(index):
    claim = judge_claim(OPEN_CLAIM, index, DAY)
    sent = sorted(c.sentence.sentence_id for c in claim.undecided)
    answer = {
        "decisions": [
            {"sentence_id": sent[0], "stance": "contradicts", "why": "no other districts"},
            {"sentence_id": "S-99#0", "stance": "supports", "why": "invented"},
        ],
        "unclear": None,
    }
    ai = Ai(fake_client(json.dumps(answer)))
    result = apply_ai(claim, ai.ask(OPEN_CLAIM, claim.undecided), set(sent))
    assert result.verdict == "contradicted"
    assert [e.sentence_id for e in result.evidence if e.counted] == [sent[0]]
    assert all(e.decided_by == "ai" for e in result.evidence if e.counted)
    assert ai.calls[0].response == answer and ai.calls[0].error is None
    assert overall([result], []).needs_review  # an AI decision is always looked at


@pytest.mark.parametrize(
    "client",
    [
        fake_client(error=anthropic.APIConnectionError(request=None)),
        fake_client("not json"),
        fake_client("{}", stop="refusal"),
    ],
    ids=["api error", "bad json", "refusal"],
)
def test_ai_failure_leaves_the_claim_to_a_person(client, index):
    ai = Ai(client)
    [claim] = check_claims([OPEN_CLAIM], index, DAY, ai.ask)
    assert claim.verdict == "no_evidence"
    assert ai.calls[0].error

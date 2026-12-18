"""
Twist 1 (data/twists/team-01): a 38-second "leaked" video of mayoral candidate Petar Lund,
posted on the day of the vote by an account created the day before, no source given. Eskmere
Public Radio (S-11) says he was on stage in Rimstad at the time and that it hasn't seen the
video file. Nothing may be said that a source sentence doesn't back up.
"""

from datetime import date, datetime
from pathlib import Path

import pytest

from app.engine.check import check_claims, claims_to_check
from app.engine.facts import extract_facts, find_numbers, split_claims
from app.engine.match import Index
from app.engine.post import Post, post_flags
from app.engine.reference import load_pack, load_twists
from app.engine.verdict import overall

DATA = Path(__file__).resolve().parents[2] / "data"
pytestmark = pytest.mark.skipif(
    not (DATA / "sample-pack").exists() or not (DATA / "twists" / "team-01").exists(),
    reason="sample pack or twist missing",
)


@pytest.fixture(scope="module")
def twist():
    publishers, sources = load_pack(DATA / "sample-pack")
    new_publishers, new_sources, tips = load_twists(DATA / "twists")
    [tip] = [t for t in tips if t["claim_id"] == "FC-319"]
    return Index(publishers + new_publishers, sources + new_sources), tip


def run(twist):
    index, tip = twist
    post = Post.from_dict(tip["post"])
    claims = check_claims(claims_to_check(tip["claim_text"], None), index, post.posted_at.date())
    return claims, overall(claims, post_flags(post))


def test_post_is_split_into_setting_and_quote(twist):
    _, tip = twist
    assert split_claims(tip["claim_text"]) == [
        "Petar Lund at the Varnholt TV studio last night, 19:40.",
        'Petar Lund said: "I will sell the Water Board to a private company."',
    ]


def test_clock_times_are_not_numbers_and_last_night_is_the_day_before():
    assert find_numbers("at 19:40") == []
    facts = extract_facts("Lund at the studio last night, 19:40.", date(2026, 12, 18))
    assert facts.dates[0].start == date(2026, 12, 17)
    assert (facts.times[0].start, facts.times[0].end) == (19 * 60 + 40, 19 * 60 + 40)


def test_setting_is_contradicted_by_the_radio_report(twist):
    [setting, _], _ = run(twist)
    assert setting.verdict == "contradicted"
    [e] = [e for e in setting.evidence if e.counted]
    assert e.sentence_id == "S-11#0" and e.decided_by == "rules"
    assert "Rimstad" in e.reason and "19:40" in e.reason


def test_quote_is_not_confirmed_and_the_radio_says_it_could_not_check(twist):
    [_, quote], _ = run(twist)
    assert quote.verdict == "no_evidence"
    assert not [e for e in quote.evidence if e.counted]
    assert "S-11#2" in quote.unclear and "cannot say how it was made" in quote.unclear


def test_red_flags_go_to_a_person(twist):
    _, result = run(twist)
    assert result.needs_review
    assert "created 1 day before" in result.review_reason
    assert "can't count as evidence" in result.review_reason
    assert "no source" in result.review_reason
    assert result.verdict != "supported"


def test_same_person_same_time_same_place_is_not_a_contradiction(twist):
    index, _ = twist
    [claim] = check_claims(
        ["Petar Lund was in Rimstad last night at 19:40."], index, date(2026, 12, 18)
    )
    assert claim.verdict == "supported"


def test_another_day_is_not_compared(twist):
    index, _ = twist
    [claim] = check_claims(
        ["Petar Lund at the Varnholt TV studio on 10 December 2026 at 19:40."],
        index,
        date(2026, 12, 18),
    )
    assert claim.verdict == "no_evidence"


@pytest.mark.parametrize(
    ("post", "flags"),
    [
        (None, []),
        (
            {
                "account": "@old",
                "account_created": "2019-01-01",
                "posted_at": "2026-12-18 10:20",
                "source_given": "https://epr.example/x",
            },
            ["can't count as evidence"],
        ),
        (
            {
                "account": "@new",
                "account_created": "2026-12-18",
                "posted_at": "2026-12-18 10:20",
                "source_given": "",
            },
            ["the same day", "can't count as evidence", "no source"],
        ),
    ],
)
def test_post_flags(post, flags):
    got = post_flags(Post.from_dict(post))
    assert len(got) == len(flags)
    assert all(f in g for f, g in zip(flags, got, strict=True))


def test_post_dates_parse():
    p = Post.from_dict({"account_created": "2026-12-17", "posted_at": "2026-12-18 10:20"})
    assert p.account_created == date(2026, 12, 17)
    assert p.posted_at == datetime(2026, 12, 18, 10, 20)

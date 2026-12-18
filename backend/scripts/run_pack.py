"""
Runs every tip of a pack through the engine (no database, no server) and prints one row per tip:
what we expected (docs/test-plan.md), what we got, and the evidence. The score goes into the
test-plan hand-in.

    uv run python scripts/run_pack.py                     # the sample pack
    uv run python scripts/run_pack.py --pack other/pack   # any pack with the same files
    uv run python scripts/run_pack.py --ai                # let the AI step look at open claims
"""

import argparse
import csv
import re
import sys
import tempfile
from datetime import date
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

from app.engine.check import check_claims, check_image, claims_to_check  # noqa: E402
from app.engine.check import image_reasons as check_reasons  # noqa: E402
from app.engine.match import Index  # noqa: E402
from app.engine.post import Post, post_flags  # noqa: E402
from app.engine.reference import load_pack, load_twists  # noqa: E402
from app.engine.verdict import overall  # noqa: E402

REPO = BACKEND.parent
PACK_DATE = date(2026, 12, 18)


def expected_from_test_plan() -> dict[str, tuple[str, bool]]:
    """Tip -> (verdict, edited image?) from the "Expected" column of docs/test-plan.md."""
    out = {}
    for line in (REPO / "docs" / "test-plan.md").read_text(encoding="utf-8").splitlines():
        cells = [c.strip() for c in line.strip("|").split("|")]
        if len(cells) > 3 and re.fullmatch(r"FC-\d+", cells[0]):
            text = cells[3].lower()
            verdict = "needs review" if text.startswith("needs review") else text.split()[0]
            out[cells[0]] = (verdict, "edited image" in text)
    return out


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pack", type=Path, default=REPO / "data" / "sample-pack")
    parser.add_argument("--twists", type=Path, default=REPO / "data" / "twists")
    parser.add_argument("--ai", action="store_true", help="ask Claude about open claims")
    args = parser.parse_args()

    publishers, sources = load_pack(args.pack)
    twist_publishers, twist_sources, twist_tips = load_twists(args.twists)
    publishers, sources = publishers + twist_publishers, sources + twist_sources
    index = Index(publishers, sources)
    ask_ai = None
    if args.ai:
        from app.engine.ai import Ai

        ask_ai = Ai().ask
    expected = expected_from_test_plan()
    overlays = Path(tempfile.mkdtemp())

    ok = total = 0
    with open(args.pack / "claims.csv", encoding="utf-8") as f:
        tips = list(csv.DictReader(f))
    tips += twist_tips
    for tip in tips:
        image_text, image_reasons, edited_found = None, [], False
        post = Post.from_dict(tip.get("post"))
        flags = post_flags(post)
        if tip["attachment"]:
            img = check_image(
                args.pack / tip["attachment"], publishers, sources, args.pack, overlays / "x.png"
            )
            image_text = img.text
            image_reasons = check_reasons(img)
            edited_found = bool(img.findings)
        today = post.posted_at.date() if post and post.posted_at else PACK_DATE
        claims = check_claims(claims_to_check(tip["claim_text"], image_text), index, today, ask_ai)
        result = overall(claims, flags + image_reasons)

        got = result.verdict + (" + edited image" if edited_found else "")
        want = expected.get(tip["claim_id"])
        mark = ""
        if want:
            verdict, edited = want
            if verdict == "needs review":
                good = result.needs_review and result.verdict == "no_evidence"
            else:
                good = result.verdict == verdict
            good = good and edited == edited_found
            ok, total = ok + good, total + 1
            mark = "OK  " if good else "FAIL"
            got += f"  (expected {verdict}{' + edited image' if edited else ''})"
        print(f"{mark:4} {tip['claim_id']}  {got}")
        for c in claims:
            print(f"        {c.verdict:13} {c.claim[:70]}")
            for e in c.evidence:
                counted = "" if e.counted else " [not counted]"
                print(f"            {e.stance:11} {e.reason[:110]}{counted}")
            if c.unclear:
                print(f"            unclear: {c.unclear}")
        if result.needs_review:
            print(f"        -> person: {result.review_reason}")
    if total:
        print(f"\n{ok}/{total} tips as expected")
    return 0 if ok == total else 1


if __name__ == "__main__":
    raise SystemExit(main())

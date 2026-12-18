"""
One check from start to finish, step by step: read image -> facts -> match -> AI fallback ->
verdict -> image diff. Read this file first; it calls everything else.

check_image(): OCR -> where it comes from -> pixel diff against the source screenshot -> overlay.
claims_to_check(): what to check: the sender's own words, or the image's when they wrote none.
check_claims(): each claim through match + verdict, with the AI only for what the rules leave open.
No database here: db.py passes the publishers and sources in.
"""

from collections.abc import Callable
from dataclasses import dataclass
from datetime import date
from pathlib import Path

from app.engine.facts import VERB, split_claims
from app.engine.image_diff import Region, diff_images, draw_overlay
from app.engine.match import Candidate, Index
from app.engine.ocr import ImageText, read_image, read_structure
from app.engine.reference import Publisher, Source
from app.engine.verdict import ClaimVerdict, apply_ai, judge_claim


@dataclass(frozen=True)
class ImageFinding:
    kind: str  # "pixel_diff"
    detail: str  # "3 regions differ from the published page (S-02.png): ..."
    source_id: str
    regions: list[Region]
    overlay: Path | None


@dataclass(frozen=True)
class ImageCheck:
    transcript: str  # every line the OCR read, in reading order
    text: ImageText  # claims, source, quote
    findings: list[ImageFinding]
    skipped: str | None  # why no pixel diff ran, when a source screenshot exists but can't be used


def check_image(
    image: Path,
    publishers: list[Publisher],
    sources: list[Source],
    pack_dir: Path,
    overlay_out: Path,
) -> ImageCheck:
    ocr = read_image(image)
    text = read_structure(ocr, publishers, sources)
    transcript = "\n".join(ocr.lines)

    source = next((s for s in sources if s.source_id == text.source_id), None)
    if source is None or not source.image_path:
        return ImageCheck(transcript, text, [], None)

    screenshot = pack_dir / source.image_path
    diff = diff_images(image, screenshot, ocr)
    if not diff.compared:
        return ImageCheck(transcript, text, [], f"{screenshot.name}: {diff.reason}")
    if not diff.regions:
        return ImageCheck(transcript, text, [], None)

    changed = ", ".join(f'"{" ".join(r.words)}"' for r in diff.regions if r.words)
    moved = ", ".join(f'"{w}"' for r in diff.regions for w in r.moved)
    detail = f"{diff.detail} ({screenshot.name})"
    if changed:
        detail += f". Changed: {changed}"
    if moved:
        detail += f". Only moved by the edit: {moved}"
    finding = ImageFinding(
        kind="pixel_diff",
        detail=detail,
        source_id=source.source_id,
        regions=diff.regions,
        overlay=draw_overlay(image, diff, overlay_out),
    )
    return ImageCheck(transcript, text, [finding], None)


def claims_to_check(text: str | None, image: ImageText | None) -> list[str]:
    """
    The sender's own claims come first: "Bus fares are going up 40%" is what they want checked,
    the screenshot is how they saw it. Only when they wrote no claim (no text, or just "Did the
    mayor really say this?") do the image's own sentences become the claims.
    """
    claims = split_claims(text) if text else []
    if not claims and image is not None:
        # A line of a screenshot without a verb is page furniture, not a claim: "News - 2 Dec
        # 2026", "Press office, Brennmoor Health Office". (What a person types is always kept.)
        claims = [c for line in image.claims for c in split_claims(line) if VERB.search(c)]
    return claims


MIN_OCR_CONFIDENCE = 60  # below this Tesseract's words are often wrong: a person reads it


def image_reasons(img: ImageCheck) -> list[str]:
    """Why a person must look at the image, whatever the claims say."""
    reasons = []
    if img.findings:
        reasons.append("The screenshot differs from the published page")
    if img.skipped:
        reasons.append(f"Could not compare with the published page: {img.skipped}")
    if img.transcript.strip() and img.text.ocr_confidence < MIN_OCR_CONFIDENCE:
        reasons.append(f"The image is hard to read (OCR confidence {img.text.ocr_confidence:.0f}%)")
    return reasons


# (claim, sentences the rules could not decide) -> [{"sentence_id", "stance", "why"}]
AskAi = Callable[[str, list[Candidate]], list[dict]]


def check_claims(
    claims: list[str], index: Index, pack_date: date, ask_ai: AskAi | None = None
) -> list[ClaimVerdict]:
    results = []
    for claim in claims:
        result = judge_claim(claim, index, pack_date)
        if result.verdict == "no_evidence" and result.undecided and not result.unclear and ask_ai:
            allowed = {c.sentence.sentence_id for c in result.undecided}
            result = apply_ai(result, ask_ai(claim, result.undecided), allowed)
        results.append(result)
    return results

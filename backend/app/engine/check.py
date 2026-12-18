"""
One check from start to finish, step by step: read image -> facts -> match -> AI fallback ->
verdict -> image diff. Read this file first; it calls everything else.

Built so far: the image steps (OCR -> where it comes from -> pixel diff against the source
screenshot -> red overlay). No database here: db.py passes the publishers and sources in.
"""

from dataclasses import dataclass
from pathlib import Path

from app.engine.image_diff import Region, diff_images, draw_overlay
from app.engine.ocr import ImageText, read_image, read_structure
from app.engine.reference import Publisher, Source


@dataclass(frozen=True)
class Finding:
    kind: str  # "pixel_diff"
    detail: str  # "3 regions differ from the published page (S-02.png): ..."
    source_id: str
    regions: list[Region]
    overlay: Path | None


@dataclass(frozen=True)
class ImageCheck:
    transcript: str  # every line the OCR read, in reading order
    text: ImageText  # claims, source, quote
    findings: list[Finding]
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
    finding = Finding(
        kind="pixel_diff",
        detail=detail,
        source_id=source.source_id,
        regions=diff.regions,
        overlay=draw_overlay(image, diff, overlay_out),
    )
    return ImageCheck(transcript, text, [finding], None)

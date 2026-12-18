"""
Edited-image check: pixel diff against the source screenshot, changed regions, and which OCR
words fall inside them.

Only images of exactly the same size are compared. Resizing blurs every edge of the text, so
the whole page would light up as "changed": a different size means no pixel diff, and the
text diff has to do the work alone.
"""

from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

from app.engine.ocr import OcrResult, Word

# A pixel counts as changed when its grey-level difference is above this (0-255).
# Measured on FC-302 vs S-02: the pasted patches' off-white background differs by 8, the
# changed glyphs by up to 255. 24 ignores faint background tints but keeps every changed letter.
PIXEL_THRESHOLD = 24
# Both images are blurred this much (px) before comparing. Chat apps re-save screenshots as
# JPEG, which adds noise up to ~60 grey levels around every letter: without the blur a genuine
# re-compressed screenshot lit up in 31 places. After it the noise is 0 and real edits still
# show (tested on a new page, JPEG quality 70/50/30).
BLUR = 1
# Changed pixels closer than about this many pixels belong to one region: the letters of
# "40 percent" are separate blobs but one edit. Lines of text are 40+ px apart, so separate
# edits on separate lines stay separate.
CELL = 8
# Regions with fewer changed pixels than this are noise (one stray antialiased dot).
MIN_PIXELS = 20
# A word is "inside" a region when at least this share of its box is covered.
MIN_WORD_OVERLAP = 0.3
# How far (px, left or right) to look for a word that was pushed along its line by a wider or
# narrower edit next to it. FC-302: "40%" is wider than "4%", so "from 1" moved 34 px right.
MAX_SHIFT = 200


@dataclass(frozen=True)
class Region:
    x: int  # tight box around the changed pixels, in image pixels
    y: int
    w: int
    h: int
    pixels: int  # number of changed pixels in it
    words: list[str]  # OCR words of the edited image inside the box that were changed
    moved: list[str]  # words inside the box that are unchanged, only pushed along the line


@dataclass(frozen=True)
class PixelDiff:
    compared: bool  # False when the sizes differ: then regions is empty and says nothing
    reason: str | None  # why nothing was compared
    regions: list[Region]

    @property
    def detail(self) -> str:
        """Text for image_findings.detail: a finding, never a verdict like "FAKE"."""
        if not self.compared:
            return f"Pixel diff skipped: {self.reason}"
        n = len(self.regions)
        return f"{n} region{'s' if n != 1 else ''} differ from the published page"


def diff_images(edited: str | Path, source: str | Path, ocr: OcrResult | None = None) -> PixelDiff:
    """Compare an image with its source screenshot. ocr is the OCR of the edited image."""
    a = Image.open(edited).convert("RGB")
    b = Image.open(source).convert("RGB")
    if a.size != b.size:
        reason = f"sizes differ ({a.size[0]}x{a.size[1]} vs {b.size[0]}x{b.size[1]})"
        return PixelDiff(compared=False, reason=reason, regions=[])

    a, b = a.filter(ImageFilter.GaussianBlur(BLUR)), b.filter(ImageFilter.GaussianBlur(BLUR))
    diff = ImageChops.difference(a, b).convert("L")
    mask = diff.point(lambda v: 255 if v > PIXEL_THRESHOLD else 0)
    regions = []
    for x0, y0, x1, y1 in _changed_boxes(mask):
        pixels = mask.crop((x0, y0, x1, y1)).histogram()[255]
        if pixels < MIN_PIXELS:
            continue
        words, moved = [], []
        for word in _words_inside(ocr, x0, y0, x1, y1) if ocr else []:
            (moved if _only_moved(a, b, word) else words).append(word.text)
        regions.append(Region(x0, y0, x1 - x0, y1 - y0, pixels, words, moved))
    regions.sort(key=lambda r: (r.y, r.x))
    return PixelDiff(compared=True, reason=None, regions=regions)


def _changed_boxes(mask: Image.Image) -> list[tuple[int, int, int, int]]:
    """
    Group changed pixels into boxes. Shrink the mask to a grid of CELL x CELL cells (a cell is
    hot if any pixel in it changed), join hot cells that touch, including diagonally and across
    one empty cell, then take the tight pixel box of each group.
    """
    width, height = mask.size
    cols, rows = -(-width // CELL), -(-height // CELL)
    hot = set()
    for r in range(rows):
        for c in range(cols):
            box = (c * CELL, r * CELL, min((c + 1) * CELL, width), min((r + 1) * CELL, height))
            if mask.crop(box).getbbox() is not None:
                hot.add((r, c))

    boxes = []
    seen = set()
    for start in sorted(hot):
        if start in seen:
            continue
        group, todo = [], [start]
        seen.add(start)
        while todo:
            r, c = todo.pop()
            group.append((r, c))
            for dr in range(-2, 3):
                for dc in range(-2, 3):
                    nb = (r + dr, c + dc)
                    if nb in hot and nb not in seen:
                        seen.add(nb)
                        todo.append(nb)
        rs = [r for r, _ in group]
        cs = [c for _, c in group]
        outer = (
            min(cs) * CELL,
            min(rs) * CELL,
            min((max(cs) + 1) * CELL, width),
            min((max(rs) + 1) * CELL, height),
        )
        x0, y0, x1, y1 = mask.crop(outer).getbbox()
        boxes.append((outer[0] + x0, outer[1] + y0, outer[0] + x1, outer[1] + y1))
    return boxes


def _words_inside(ocr: OcrResult, x0: int, y0: int, x1: int, y1: int) -> list[Word]:
    inside = []
    for word in ocr.words:
        ix = max(0, min(x1, word.x + word.w) - max(x0, word.x))
        iy = max(0, min(y1, word.y + word.h) - max(y0, word.y))
        if word.w * word.h and ix * iy >= MIN_WORD_OVERLAP * word.w * word.h:
            inside.append(word)
    return inside


def _only_moved(edited: Image.Image, source: Image.Image, word: Word) -> bool:
    """True when the word's pixels appear unchanged in the source, shifted along the same line."""
    box = (word.x, word.y, word.x + word.w, word.y + word.h)
    patch = edited.crop(box)
    for shift in range(-MAX_SHIFT, MAX_SHIFT + 1):
        if shift == 0 or word.x + shift < 0 or word.x + word.w + shift > source.width:
            continue
        moved_box = (box[0] + shift, box[1], box[2] + shift, box[3])
        diff = ImageChops.difference(patch, source.crop(moved_box)).convert("L")
        if max(diff.getextrema()) <= PIXEL_THRESHOLD:
            return True
    return False


def draw_overlay(edited: str | Path, diff: PixelDiff, out: str | Path, pad: int = 6) -> Path:
    """Save a copy of the edited image with each changed region boxed in red."""
    image = Image.open(edited).convert("RGBA")
    layer = Image.new("RGBA", image.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    for r in diff.regions:
        box = (r.x - pad, r.y - pad, r.x + r.w + pad, r.y + r.h + pad)
        draw.rectangle(box, fill=(220, 0, 0, 50), outline=(220, 0, 0, 255), width=3)
    out = Path(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    Image.alpha_composite(image, layer).convert("RGB").save(out)
    return out

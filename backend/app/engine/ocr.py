"""
Image -> words with positions (Tesseract), then structure: URL bar -> publisher, headline,
body, quote + who said it, @handle.

Step 1, read_image(): every word with its box and confidence, grouped into lines.
Step 2, clean_sentences(): drop noise lines, join lines into paragraphs, split into sentences,
drop duplicates. Later steps (source detection, quote cards) are still to do.
"""

import re
from dataclasses import dataclass
from pathlib import Path
from statistics import median

import pytesseract
from PIL import Image


@dataclass(frozen=True)
class Word:
    text: str
    conf: float  # Tesseract's confidence, 0-100. Below ~60 means "not sure what this says".
    x: int  # box of the word in image pixels: left, top, width, height.
    y: int  # Kept so image_diff.py can say WHICH words sit inside a changed region.
    w: int
    h: int
    line: int  # index into OcrResult.lines, in reading order (top to bottom)


@dataclass(frozen=True)
class OcrResult:
    words: list[Word]
    lines: list[str]  # the words of each line joined with spaces, in reading order
    mean_conf: float  # average word confidence; stored as checks.ocr_confidence


def read_image(path: str | Path) -> OcrResult:
    """Run Tesseract on one image and return its words, lines and mean confidence."""
    # Grayscale: colour adds nothing for reading text. We do NOT invert dark images:
    # tested on the dark quote cards (FC-310/311), Tesseract 5 reads them the same either way.
    image = Image.open(path).convert("L")

    # image_to_data (not image_to_string) gives one row per word with its box and confidence.
    data = pytesseract.image_to_data(image, output_type=pytesseract.Output.DICT)

    words: list[Word] = []
    line_index: dict[tuple[int, int, int], int] = {}  # Tesseract's line id -> our line number
    for i, text in enumerate(data["text"]):
        text = text.strip()
        if not text:  # Tesseract also returns empty rows for blocks and paragraphs: skip them
            continue
        # Tesseract numbers lines inside paragraphs inside blocks. The three together identify
        # one line; we turn that into a simple running number in the order Tesseract reads.
        tess_line = (data["block_num"][i], data["par_num"][i], data["line_num"][i])
        line = line_index.setdefault(tess_line, len(line_index))
        words.append(
            Word(
                text=text,
                conf=float(data["conf"][i]),
                x=data["left"][i],
                y=data["top"][i],
                w=data["width"][i],
                h=data["height"][i],
                line=line,
            )
        )

    lines = [" ".join(w.text for w in words if w.line == n) for n in range(len(line_index))]
    mean_conf = sum(w.conf for w in words) / len(words) if words else 0.0
    return OcrResult(words=words, lines=lines, mean_conf=round(mean_conf, 1))


# ───────────────────────────── Step 2: noise filter + sentences ─────────────────────────────

# Phone status bar tokens: clock "09:41", network "4G"/"LTE", battery "82%".
STATUS_TOKEN = re.compile(r"^(\d{1,2}:\d{2}|[2345]G|LTE|5GE|\d{1,3}%)$")
# Social counters: "128 replies 412 reposts 1,030 likes", also "1.2K views".
SOCIAL_COUNTERS = re.compile(
    r"^(\d[\d,.]*[KkM]?\s+(replies|reply|reposts|repost|likes|like|comments|comment|"
    r"shares|share|views|quotes)\s*)+$",
    re.IGNORECASE,
)
# A big opening quote mark on a quote card is read as "66" (or "99" for a closing one).
QUOTE_GLYPHS = {"66", "99", "\u201c", "\u201d", '"', "\u00ab", "\u00bb"}
# A web address or bare domain: "transit.varnholt.example/news/fares-2027".
URL_LINE = re.compile(r"^(https?://)?[\w-]+(\.[\w-]+)+(/\S*)?$")
# Sentence end: . ! or ? followed by a space and a capital letter or digit.
SENTENCE_END = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9])")


def is_noise(line: str) -> bool:
    """True for lines that are phone or app chrome, not content."""
    tokens = line.split()
    if all(STATUS_TOKEN.match(t) for t in tokens):  # every token is clock/network/battery
        return True
    if SOCIAL_COUNTERS.match(line):
        return True
    return len(tokens) == 1 and tokens[0] in QUOTE_GLYPHS


def clean_sentences(result: OcrResult) -> list[str]:
    """Noise-free sentences of the image, in reading order, without repeated text."""
    paragraphs = _drop_repeated_paragraphs(_join_into_paragraphs(result))
    return [s for p in paragraphs for s in SENTENCE_END.split(" ".join(p))]


def _join_into_paragraphs(result: OcrResult) -> list[list[str]]:
    """
    A line on screen is not a sentence: "Water supply in the Harbour / district will be ...".
    Two lines belong to the same paragraph when the gap between them is small and the text
    has about the same height. Headlines, body text and image cards have different heights,
    so they stay apart.

    Measured on FC-302 (text 22 px high): gap inside a paragraph 18 px, between paragraphs
    44 px. A limit of 1.2 x the text height (26 px) sits clearly between the two.
    """
    paragraphs: list[list[str]] = []  # each paragraph is a list of its lines
    prev = None  # (bottom, height) of the previous kept line
    for n, text in enumerate(result.lines):
        if is_noise(text):
            continue
        words = [w for w in result.words if w.line == n]
        top = min(w.y for w in words)
        bottom = max(w.y + w.h for w in words)
        height = median(w.h for w in words)
        is_url = bool(
            URL_LINE.match(text)
        )  # always its own line: step 3 reads it to find the source
        same_paragraph = (
            not is_url
            and prev is not None
            and top - prev[0] < 1.2 * prev[1]  # gap smaller than ~one line of text
            and abs(height - prev[1]) <= 0.25 * max(height, prev[1])  # similar text size
        )
        if same_paragraph:
            paragraphs[-1].append(text)
        else:
            paragraphs.append([text])
        prev = None if is_url else (bottom, height)
    return paragraphs


def _drop_repeated_paragraphs(paragraphs: list[list[str]]) -> list[list[str]]:
    """
    Drop a paragraph when every one of its lines already appears in the rest of the image.
    Example: FC-307's image card ("HARBOUR DISTRICT / 13 January 2027 / 09:00 to 15:00")
    repeats the post above it. Checked line by line because, joined, the card reads
    "13 January 2027 09:00 to 15:00", which is not word-for-word in the post.
    """

    def norm(s: str) -> str:
        return " ".join(s.lower().split())

    kept = []
    for i, para in enumerate(paragraphs):
        rest = norm(" ".join(" ".join(p) for j, p in enumerate(paragraphs) if j != i))
        if not all(norm(line) in rest for line in para):
            kept.append(para)
    return kept

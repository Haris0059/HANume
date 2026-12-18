"""
Image -> words with positions (Tesseract), then structure: URL bar -> publisher, headline,
body, quote + who said it, @handle.

Step 1, read_image(): every word with its box and confidence, grouped into lines.
Step 2, clean_sentences(): drop noise lines, join lines into paragraphs, split into sentences,
drop repeated text.
Step 3+4, read_structure(): find where the image comes from (URL, domain, publisher name),
take those lines out of the claims, and turn a quote card into quote + speaker.
"""

import re
from dataclasses import dataclass
from difflib import SequenceMatcher
from pathlib import Path
from statistics import median

import pytesseract
from PIL import Image

from app.engine.reference import Publisher, Source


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
    return _sentences(_paragraphs(result))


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
        # A URL is always its own paragraph: step 3 reads it to find the source.
        is_url = bool(URL_LINE.match(text))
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

    # Exact copies first, keeping the first one. Without this, two identical paragraphs would
    # each "appear in the rest" (in the other copy) and BOTH would be dropped below.
    unique: list[list[str]] = []
    for para in paragraphs:
        if all(_norm(" ".join(para)) != _norm(" ".join(u)) for u in unique):
            unique.append(para)

    kept = []
    for i, para in enumerate(unique):
        rest = _norm(" ".join(" ".join(p) for j, p in enumerate(unique) if j != i))
        if not all(_norm(line) in rest for line in para):
            kept.append(para)
    return kept


def _norm(text: str) -> str:
    """Lowercase, single spaces: for comparing text that may differ in case or spacing."""
    return " ".join(text.lower().split())


def _paragraphs(result: OcrResult) -> list[list[str]]:
    """Step 2 without the final sentence split: noise-free paragraphs, each a list of lines."""
    return _drop_repeated_paragraphs(_join_into_paragraphs(result))


def _sentences(paragraphs: list[list[str]]) -> list[str]:
    return [s for p in paragraphs if p for s in SENTENCE_END.split(" ".join(p))]


# ─────────────────────── Step 3 + 4: where it comes from, quote cards ───────────────────────

# "@varnholtwater - 9 Dec": the author line of a social post.
HANDLE = re.compile(r"@\w+")
# A short line this similar to a publisher name is that publisher's header, even when OCR
# garbled it. Measured: "nholt T t Authority" vs "Varnholt Transit Authority" = 0.80; the most
# similar real content line ("Contact: press office, Varnholt Transit Authority") = 0.69.
HEADER_SIMILARITY = 0.75


@dataclass(frozen=True)
class Quote:
    text: str  # "We will close three library branches in 2027."
    speaker: str  # "Ilse Brandvold"
    speaker_title: str | None  # "Mayor of Varnholt"


@dataclass(frozen=True)
class ImageText:
    claims: list[str]  # sentences to fact-check, with the "where from" lines taken out
    source_id: str | None  # set when the full URL matches a known source (FC-302 -> S-02)
    publisher_id: str | None  # set from the source, the domain or the publisher name
    found_by: str | None  # "url", "domain", "name" or None: how sure we are, best first
    quote: Quote | None  # set for quote cards (FC-310 / FC-311)
    ocr_confidence: float  # mean word confidence of the whole image (blurry-image check)


def read_structure(
    result: OcrResult, publishers: list[Publisher], sources: list[Source]
) -> ImageText:
    """Steps 3 and 4 on top of step 2: the claims of an image, its source, and its quote."""
    paragraphs = _paragraphs(result)

    # Step 3: lines that say where the image comes from. Each one is also taken OUT of the
    # paragraphs, because "water.varnholt.example" or "@varnholtwater - 9 Dec" is not a claim.
    found: dict[str, Source | Publisher] = {}  # "url" / "domain" / "name" -> what it found
    for para in paragraphs:
        for line in list(para):
            hit = _where_from(line, publishers, sources)
            if hit is not None:
                kind, thing = hit
                found.setdefault(kind, thing)  # first hit of each kind wins
                para.remove(line)
            elif HANDLE.search(line):  # author line of a post we can't tie to a publisher
                para.remove(line)
    paragraphs = [p for p in paragraphs if p]

    source_id = publisher_id = found_by = None
    for kind in ("url", "domain", "name"):  # most certain first
        if kind in found:
            thing = found[kind]
            found_by = kind
            publisher_id = thing.publisher_id
            source_id = thing.source_id if isinstance(thing, Source) else None
            break

    # Step 4: a quote card. The big quote mark (read as "66") is the sign; step 2 dropped it as
    # noise, so look for it in the raw lines. The last paragraph is the signature: first line
    # the name, the rest the title. Everything before it is the quote.
    quote = None
    claims = _sentences(paragraphs)
    has_quote_mark = any(line.strip() in QUOTE_GLYPHS for line in result.lines)
    if has_quote_mark and len(paragraphs) >= 2:
        *quote_paras, signature = paragraphs
        quote = Quote(
            text=" ".join(" ".join(p) for p in quote_paras),
            speaker=signature[0],
            speaker_title=" ".join(signature[1:]) or None,
        )
        claims = [quote.text]  # the quote is the claim; the signature says who it's from

    return ImageText(
        claims=claims,
        source_id=source_id,
        publisher_id=publisher_id,
        found_by=found_by,
        quote=quote,
        ocr_confidence=result.mean_conf,
    )


def _clean_url(url: str) -> str:
    """Compare URLs without scheme, "www." or trailing slash: OCR shows only what the bar shows."""
    url = url.strip().lower()
    url = re.sub(r"^https?://", "", url)
    url = re.sub(r"^www\.", "", url)
    return url.rstrip("/")


def _where_from(
    line: str, publishers: list[Publisher], sources: list[Source]
) -> tuple[str, Source | Publisher] | None:
    """If this line tells where the image comes from, return (how, what). Else None."""
    if URL_LINE.match(line):
        url = _clean_url(line)
        for source in sources:
            if _clean_url(source.url) == url:
                return "url", source
        domain = url.split("/")[0]
        for publisher in publishers:
            if _clean_url(publisher.website) == domain:
                return "domain", publisher
        return None

    for publisher in publishers:
        name = publisher.name.lower()
        # The name itself, or the name followed by a @handle ("Varnholt Water Board").
        if _norm(line) == name or (name in _norm(line) and HANDLE.search(line)):
            return "name", publisher
        # A garbled header: short, and very similar to the name.
        short = len(line) <= len(publisher.name) + 5
        similar = SequenceMatcher(None, _norm(line), name).ratio() >= HEADER_SIMILARITY
        if short and similar:
            return "name", publisher
    return None

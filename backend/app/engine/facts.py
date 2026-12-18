"""
Text -> facts the rules can compare.

find_numbers(): numbers with unit and comparator ("more than 40,000", "4 percent").
find_dates(): dates resolved against the pack date ("January" -> 2027-01), ambiguous ones flagged.
is_negated() / direction(): "not", "no" ... and up / down words.
split_claims(): a tip -> separate claims, without metadata lines.
extract_facts(): all of the above for one sentence.
"""

import calendar
import re
from dataclasses import dataclass
from datetime import date, timedelta


@dataclass(frozen=True)
class Number:
    value: float
    unit: str | None  # "%", "EUR" or None
    comparator: str  # "=", ">", ">=", "<", "<="
    text: str  # as written, for the reason shown to the user


MONTHS = (
    "january|february|march|april|may|june|july|august|september|october|november|december"
    "|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec"
)

# Dates and times are not quantities. They are removed before looking for numbers,
# otherwise "13 January 2027" would give 13 and 2027. Dates are step 2.
DATES = re.compile(
    rf"\b\d{{1,2}}(st|nd|rd|th)?\s+({MONTHS})\b(\s+\d{{4}})?"  # 13 January 2027
    rf"|\b({MONTHS})\s+\d{{4}}\b"  # June 2027
    rf"|\b({MONTHS})\s+\d{{1,2}}(st|nd|rd|th)?\b(,?\s+\d{{4}})?"  # March 4, 2027
    r"|\b\d{1,2}:\d{2}\b"  # 09:00
    r"|\b\d{1,2}/\d{1,2}(/\d{2,4})?\b"  # 04/03, 04/03/2027
    r"|\b(19|20)\d{2}\b",  # a bare year: 2027
    re.IGNORECASE,
)

WORD_NUMBERS = {
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8,
    "nine": 9, "ten": 10, "eleven": 11, "twelve": 12, "twenty": 20, "fifty": 50, "hundred": 100,
}  # fmt: skip
SCALES = {"thousand": 1e3, "million": 1e6, "billion": 1e9}
COMPARATORS = {
    "more than": ">", "over": ">", "above": ">",
    "at least": ">=",
    "less than": "<", "fewer than": "<", "under": "<", "below": "<",
    "up to": "<=", "at most": "<=",
}  # fmt: skip

NUMBER = re.compile(
    r"(\b(?P<cmp>" + "|".join(COMPARATORS) + r")\b)?[\s-]*"
    r"(?P<eur>\bEUR\b|€)?\s*"
    # 41,500 | 2.08 | 65 in "over-65s" | three
    r"(?P<num>(\d{1,3}(,\d{3})+|\d+)(\.\d+)?(?!\.?\d)|\b(" + "|".join(WORD_NUMBERS) + r")\b)"
    r"(\s*\b(?P<scale>" + "|".join(SCALES) + r")\b)?"
    r"(\s*(?P<pct>%|\bpercent\b|\bper cent\b))?"
    r"(\s*\b(?P<eur_after>EUR|euros?)\b)?",
    re.IGNORECASE,
)


# "went up to 6%" means "rose to 6%", not "at most 6%".
MOVED = re.compile(
    r"\b(went|gone|go|goes|going|rose|risen|rise|rises|climbed|jumped|grew)\s*$", re.I
)

# OCR glues words to numbers ("from1 January"); split them so the date is still seen as a date.
GLUED = re.compile(r"(?<=[a-z])(?=\d)")


def find_numbers(sentence: str) -> list[Number]:
    text = TIME.sub(" ", DATES.sub(" ", GLUED.sub(" ", sentence)))  # 19:40 is a time
    numbers = []
    for m in NUMBER.finditer(text):
        raw = m["num"].lower()
        value = WORD_NUMBERS[raw] if raw in WORD_NUMBERS else float(raw.replace(",", ""))
        if m["scale"]:
            value *= SCALES[m["scale"].lower()]
        unit = "%" if m["pct"] else "EUR" if (m["eur"] or m["eur_after"]) else None
        comparator = COMPARATORS[m["cmp"].lower()] if m["cmp"] else "="
        if m["cmp"] and m["cmp"].lower() == "up to" and MOVED.search(text[: m.start()]):
            comparator = "="
        numbers.append(Number(float(value), unit, comparator, m.group(0).strip(" -")))
    return numbers


# Dates


@dataclass(frozen=True)
class DateFact:
    start: date | None  # first day the text covers ("June 2027" -> 2027-06-01)
    end: date | None  # last day it covers ("June 2027" -> 2027-06-30). None when ambiguous
    relation: str  # "from", "until" or "at": the word before it decides
    ambiguous: bool  # "04/03": 4 March or 3 April? Never guessed, sent to review
    text: str


_FULL = MONTHS.split("|")[:12]
_MONTH_NO = {name: i for i, full in enumerate(_FULL, 1) for name in (full, full[:3])} | {"sept": 9}
_M = MONTHS
DATE_PATTERN = re.compile(
    rf"(?P<end>\bthe end of )?(?:"
    rf"\b(?P<d1>\d{{1,2}})(?:st|nd|rd|th)?\s+(?P<m1>{_M})\b(?:,?\s+(?P<y1>\d{{4}}))?"
    rf"|\b(?P<m2>{_M})\s+(?P<d2>\d{{1,2}})(?:st|nd|rd|th)?\b(?:,?\s+(?P<y2>\d{{4}}))?"
    rf"|\b(?P<m3>{_M})\b(?:\s+(?P<y3>\d{{4}}))?"
    r"|\b(?P<a>\d{1,2})/(?P<b>\d{1,2})(?:/(?P<y4>\d{2,4}))?"
    r"|\b(?P<rel>this year|last year|next year|a year ago|a year earlier)"
    r"|\b(?P<day>last night|last evening|yesterday|today|tonight"
    r"|this (?:morning|afternoon|evening))"
    r"|\b(?P<y5>(19|20)\d{2})\b)",
    re.IGNORECASE,
)
RELATION = re.compile(r"\b(from|since|starting|until|till|through|by)\s+(the end of\s+)?$", re.I)


def find_dates(sentence: str, pack_date: date, today: date | None = None) -> list[DateFact]:
    """today: the day "yesterday" and "last night" count from (a post's or a source's date)."""
    text = GLUED.sub(" ", sentence)
    dates = []
    for m in DATE_PATTERN.finditer(text):
        if m["m3"] and m["m3"] == "may":  # lowercase "may" is a verb, "May" the month
            continue
        try:
            start, end, ambiguous = _resolve(m, pack_date, today or pack_date)
        except ValueError:  # "30 February", "31/04": not a real date, so a person decides
            start, end, ambiguous = None, None, True
        before = RELATION.search(text[: m.start()])
        word = before[1].lower() if before else ""
        relation = "from" if word in ("from", "since", "starting") else "until" if word else "at"
        dates.append(DateFact(start, end, relation, ambiguous, m.group(0).strip()))
    return dates


def _resolve(m: re.Match, pack_date: date, today: date) -> tuple[date | None, date | None, bool]:
    if m["day"]:
        word = m["day"].lower()
        day = today - timedelta(days=1) if word.startswith(("last", "yester")) else today
        return day, day, False
    if m["rel"]:
        shift = {"this year": 0, "next year": 1}.get(m["rel"].lower(), -1)
        y = pack_date.year + shift
        return date(y, 1, 1), date(y, 12, 31), False
    if m["y5"]:
        y = int(m["y5"])
        return date(y, 1, 1), date(y, 12, 31), False
    if m["a"]:
        a, b = int(m["a"]), int(m["b"])
        if a <= 12 and b <= 12 and a != b:  # both could be the month: don't guess
            return None, None, True
        day, month = (a, b) if b <= 12 else (b, a)
        year = _year(m["y4"], month, pack_date)
        return date(year, month, day), date(year, month, day), False
    name = (m["m1"] or m["m2"] or m["m3"]).lower()
    month = _MONTH_NO[name]
    year = _year(m["y1"] or m["y2"] or m["y3"], month, pack_date)
    last = calendar.monthrange(year, month)[1]
    day = m["d1"] or m["d2"]
    if day:
        return date(year, month, int(day)), date(year, month, int(day)), False
    if m["end"]:  # "the end of June 2027" is one day
        return date(year, month, last), date(year, month, last), False
    return date(year, month, 1), date(year, month, last), False


def _year(text: str | None, month: int, pack_date: date) -> int:
    """No year given: the next time that month comes ("January" in Dec 2026 -> 2027)."""
    if text:
        return int(text) + (2000 if len(text) == 2 else 0)
    return pack_date.year if month >= pack_date.month else pack_date.year + 1


# Times of day, places and names: enough to say "he can't have been in two places at once"

TIME = re.compile(r"\b([01]?\d|2[0-3]):([0-5]\d)\b")
TIME_SPAN = re.compile(
    r"\b(?:from|between)\s+([01]?\d|2[0-3]):([0-5]\d)\s+(?:to|and|until|till|-)\s+"
    r"([01]?\d|2[0-3]):([0-5]\d)\b",
    re.IGNORECASE,
)
_CAP = r"[A-Z][\w'-]*"
# "at the Varnholt TV studio", "in Rimstad", "at a public rally in Rimstad" (-> Rimstad)
PLACE = re.compile(
    rf"\b(?:in|at)\s+(?:(?:the|a|an)\s+)?(?:[a-z]+\s+){{0,2}}?({_CAP}(?:\s+{_CAP})*)"
)
NAME = re.compile(rf"\b({_CAP}(?:\s+{_CAP})+)")


@dataclass(frozen=True)
class TimeSpan:
    start: int  # minutes after midnight
    end: int
    text: str


def find_times(sentence: str) -> list[TimeSpan]:
    spans, used = [], []
    for m in TIME_SPAN.finditer(sentence):
        a, b = int(m[1]) * 60 + int(m[2]), int(m[3]) * 60 + int(m[4])
        spans.append(TimeSpan(a, b, m.group(0)))
        used.append(m.span())
    for m in TIME.finditer(sentence):
        if not any(a <= m.start() < b for a, b in used):
            t = int(m[1]) * 60 + int(m[2])
            spans.append(TimeSpan(t, t, m.group(0)))
    return spans


def find_places(sentence: str) -> list[str]:
    return [m[1] for m in PLACE.finditer(sentence)]


def find_names(sentence: str) -> set[str]:
    """Names of two or more capitalised words that are not places: "Petar Lund"."""
    places = find_places(sentence)
    first = sentence.split()[0] if sentence.split() else ""
    names = set()
    for m in NAME.finditer(sentence):
        name = m[1]
        if name.split()[0] == first and name.split()[0].isupper():
            name = " ".join(name.split()[1:])  # "LEAKED Petar Lund" -> "Petar Lund"
        if len(name.split()) > 1 and not any(name in p or p in name for p in places):
            names.add(name)
    return names


# Negation and direction

NEGATION = re.compile(r"\b(not|no|never|none|nor|without|cannot)\b|n't\b", re.IGNORECASE)
UP = re.compile(
    r"\b(up|rises?|rose|risen|increase[sd]?|more|higher|grows?|grew|gains?|(re)?open(s|ed)?)\b",
    re.IGNORECASE,
)
DOWN = re.compile(
    r"\b(down|falls?|fell|fallen|drops?|dropped|decrease[sd]?|fewer|less|lower|cuts?|"
    r"close[sd]?|closing|reduce[sd]?|interrupt(s|ed|ion)?|suspend(s|ed)?|shut|stop(s|ped)?)\b",
    re.IGNORECASE,
)


def is_negated(sentence: str) -> bool:
    return bool(NEGATION.search(sentence))


def direction(sentence: str) -> str | None:
    """ "up", "down", or None when the sentence has neither or both."""
    text = re.sub(r"\b(more|fewer|less) than\b", " ", sentence, flags=re.I)  # a comparison
    up, down = bool(UP.search(text)), bool(DOWN.search(text))
    return "up" if up and not down else "down" if down and not up else None


# Claims

SENTENCE_END = re.compile(r"(?<=[.!?\"”])\s+(?=[\"“]?[A-Z0-9])")
LABEL = re.compile(r"^[A-Z]{3,}( [A-Z]{3,})?:\s*")  # "LEAKED: ", "BREAKING NEWS: "
QUOTE = re.compile(r'^["“](?P<q>.+?)[.!?]?["”][.!?]?$')
METADATA = re.compile(
    r"^(press release|contact|posted|published|updated|source|photo|read more|share)\b",
    re.IGNORECASE,
)
VERB = re.compile(
    r"\b(is|are|was|were|will|would|has|have|had|can|could|did|does|says?|said|costs?|"
    r"opens?|closes?|stays?|admits?|went|goes|cut|rises?|falls?)\b|\b\w{3,}ed\b",
    re.IGNORECASE,
)


def split_claims(text: str) -> list[str]:
    claims = []
    speaker = None  # the person named before a bare quote: the quote is checked as theirs
    for sentence in SENTENCE_END.split(text.strip()):
        sentence = LABEL.sub("", sentence.strip())
        quote = QUOTE.match(sentence)
        if quote and speaker:
            sentence = f'{speaker} said: "{quote["q"]}."'
        if METADATA.match(sentence) or sentence.endswith("?") or len(sentence.split()) < 3:
            continue  # "Press release ...", a question, "Planned maintenance."
        names = sorted(find_names(sentence), key=sentence.find)
        speaker = speaker or (names[0] if names else None)
        claims += [sentence] if quote else _split_and(sentence)
    return claims


def _split_and(sentence: str) -> list[str]:
    """
    "The council voted for 12 electric buses and free bus travel for students."
    -> "The council voted for 12 electric buses." + "The council voted for free bus travel for
    students." Only when both halves have 3+ words; a half without a verb borrows the start of
    the first half up to its verb (and the word after it).
    """
    left, sep, right = sentence.partition(" and ")
    if not sep or len(left.split()) < 3 or len(right.split()) < 3:
        return [sentence]
    if not VERB.search(right):
        verb = VERB.search(left)
        if not verb:
            return [sentence]
        rest = left[verb.end() :].split()
        prefix = left[: verb.end()]
        # "voted for X and for Y": the right half already has the "for".
        if rest and right.split()[0].lower() != rest[0].lower():
            prefix += " " + rest[0]
        right = f"{prefix} {right}"
    left = left.rstrip(",") + "."
    return [left, *_split_and(right)]


# All facts of one sentence


@dataclass(frozen=True)
class Facts:
    sentence: str
    numbers: list[Number]
    dates: list[DateFact]
    negated: bool
    direction: str | None
    times: list[TimeSpan]
    places: list[str]
    names: set[str]


def extract_facts(sentence: str, pack_date: date, today: date | None = None) -> Facts:
    return Facts(
        sentence=sentence,
        numbers=find_numbers(sentence),
        dates=find_dates(sentence, pack_date, today),
        times=find_times(sentence),
        places=find_places(sentence),
        names=find_names(sentence),
        negated=is_negated(sentence),
        direction=direction(sentence),
    )

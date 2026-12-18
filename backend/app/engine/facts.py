"""
Text -> facts the rules can compare.

Step 1, find_numbers(): numbers with unit and comparator ("more than 40,000", "4 percent").
Next: dates, negation, direction words, splitting a tip into claims.
"""

import re
from dataclasses import dataclass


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
    r"(?P<cmp>" + "|".join(COMPARATORS) + r")?[\s-]*"
    r"(?P<eur>EUR|€)?\s*"
    # 41,500 | 2.08 | 65 in "over-65s" | three
    r"(?P<num>(\d{1,3}(,\d{3})+|\d+)(\.\d+)?(?!\.?\d)|\b(" + "|".join(WORD_NUMBERS) + r")\b)"
    r"(\s*(?P<scale>" + "|".join(SCALES) + r"))?"
    r"(\s*(?P<pct>%|percent|per cent))?"
    r"(\s*(?P<eur_after>EUR|euros?))?",
    re.IGNORECASE,
)


# "went up to 6%" means "rose to 6%", not "at most 6%".
MOVED = re.compile(
    r"\b(went|gone|go|goes|going|rose|risen|rise|rises|climbed|jumped|grew)\s*$", re.I
)

# OCR glues words to numbers ("from1 January"); split them so the date is still seen as a date.
GLUED = re.compile(r"(?<=[a-z])(?=\d)")


def find_numbers(sentence: str) -> list[Number]:
    text = DATES.sub(" ", GLUED.sub(" ", sentence))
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

"""
Claim -> source sentences -> supports / contradicts / unknown, with a reason a person can read.

retrieve(): which source sentences talk about the same thing as the claim. Word overlap, rare
words count more (a word found in every source says little), plus a few synonyms. The rest of
the source page counts too, so "This is a rise of 4 percent" is found for "Bus fares are going
up 40%": the page it is on is about bus fares.

compare(): our rules on the facts of claim and sentence (numbers, dates, negation, direction,
"rejected" / "false"). Every stance comes with the reason. No rule fits -> None (unknown).
"""

import math
import re
from dataclasses import dataclass
from datetime import date

from app.engine.facts import Facts, Number, extract_facts
from app.engine.reference import Publisher, Source

# Words

STOPWORD_TEXT = """
    a an the and or but of in on at to for from by with as is are was were be been being will
    would can could should may might has have had do does did this that these those it its it's
    there their they them he she his her we our you your i me my not no never than then so very
    just only also all any some each every same over under more most less fewer up down into
    out about after before again what which who whom when where why how really says said say
    going go goes went new other such per year years ago earlier last month months week weeks
    day days today now currently"""
# Time words are left to the date rules: "a year ago" says when, not what.
STOPWORDS = frozenset(STOPWORD_TEXT.split())
# Different words for the same thing in the sources. Left: as people write it; right: one form.
SYNONYMS = {
    "job": "work",
    "jobs": "work",
    "employed": "work",
    "employment": "work",
    "jab": "vaccine",
    "jabs": "vaccine",
    "vaccination": "vaccine",
    "vaccinations": "vaccine",
    "fare": "ticket",
    "fares": "ticket",
    "cuts": "cut",
    "interrupted": "cut",
    "interruption": "cut",
    "nightly": "night",
    "nights": "night",
    "libraries": "library",
    "branch": "library",
    "branches": "library",
    "reopen": "open",
    "reopens": "open",
    "opens": "open",
    "opened": "open",
    "closes": "close",
    "closed": "close",
    "closure": "close",
    "shut": "close",
    "rose": "rise",
    "rises": "rise",
    "risen": "rise",
    "increase": "rise",
    "increases": "rise",
    "fell": "fall",
    "falls": "fall",
    "decrease": "fall",
    "decreases": "fall",
    "percent": "%",
    "per cent": "%",
    "voted": "vote",
    "votes": "vote",
    "approved": "vote",
    "visitors": "visitor",
}
WORD = re.compile(r"\d+(?:[.,]\d+)*|%|[a-z]+(?:-[a-z]+)?", re.IGNORECASE)


def _stem(word: str) -> str:
    """Rough English stem: enough to make "buses" = "bus" and "voted" = "votes"."""
    if len(word) <= 3 or not word.isalpha():
        return word
    if word.endswith("ies"):
        return word[:-3] + "y"
    for suffix in ("ing", "ed", "es", "s"):
        if word.endswith(suffix) and len(word) - len(suffix) >= 3 and not word.endswith("ss"):
            word = word[: -len(suffix)]
            break
    return word[:-1] if word.endswith("e") and len(word) > 3 else word


def words(text: str) -> set[str]:
    """Content words of a text, normalised: lowercase, synonyms, stems, numbers as written."""
    out = set()
    for raw in WORD.findall(text.lower().replace("over-65s", "over 65")):
        raw = raw.replace(",", "") if raw[0].isdigit() else raw
        for part in raw.split("-") if not raw[0].isdigit() else [raw]:
            if part in STOPWORDS or not part:
                continue
            out.add(SYNONYMS.get(part, _stem(SYNONYMS.get(part, part))))
    return out


# Retrieve


@dataclass(frozen=True)
class Sentence:
    sentence_id: str  # S-02#1
    text: str
    source: Source
    publisher: Publisher


@dataclass(frozen=True)
class Candidate:
    sentence: Sentence
    score: float  # 0..1: how much of the claim this sentence (or its page) covers
    own: float  # 0..1: the sentence alone, without its page
    shared: tuple[str, ...]  # the words that matched, to explain why it was picked


class Index:
    """Every source sentence with its words, and how rare each word is."""

    def __init__(self, publishers: list[Publisher], sources: list[Source]):
        by_id = {p.publisher_id: p for p in publishers}
        self.sentences = [
            Sentence(f"{s.source_id}#{n}", text, s, by_id[s.publisher_id])
            for s in sources
            for n, text in enumerate(s.sentences)
        ]
        self.words = {x.sentence_id: words(x.text) for x in self.sentences}
        self.page_words = {
            s.source_id: words(s.title + " " + " ".join(s.sentences)) for s in sources
        }
        n = len(self.sentences) or 1
        df: dict[str, int] = {}
        for ws in self.words.values():
            for w in ws:
                df[w] = df.get(w, 0) + 1
        # Rare words weigh more. A word no source uses gets the weight of a word used once.
        self.idf = {w: math.log(1 + n / c) for w, c in df.items()}
        self.unseen = math.log(1 + n)

    def weight(self, ws: set[str]) -> float:
        return sum(self.idf.get(w, self.unseen) for w in ws)


PAGE_WEIGHT = 0.6  # how much the page around a sentence counts, next to the sentence itself
MIN_SCORE = 0.25  # below this a sentence is not about the claim at all


def retrieve(claim: str, index: Index, top: int = 6) -> list[Candidate]:
    claim_words = words(claim)
    total = index.weight(claim_words)
    if not total:
        return []
    out = []
    for s in index.sentences:
        shared = claim_words & index.words[s.sentence_id]
        own = index.weight(shared) / total
        page = index.weight(claim_words & index.page_words[s.source.source_id]) / total
        score = max(own, PAGE_WEIGHT * page)
        if score >= MIN_SCORE:
            out.append(Candidate(s, round(score, 3), round(own, 3), tuple(sorted(shared))))
    out.sort(key=lambda c: (c.score, c.own), reverse=True)
    return out[:top]


# Compare

# A sentence that calls the claim false or turned down.
REJECTS = re.compile(
    r"\b(rejected|refused|denied|dismissed|turned down|voted down|is false|are false|untrue|"
    r"not true|fake|no truth)\b",
    re.IGNORECASE,
)
OWN_TOPIC = 0.5  # rules about the whole statement need the sentence itself to be on topic
# A matching date only shows the claim is right when the sentence also covers the rest of it:
# "The water cut on 13 January affects every district" is not backed by a sentence that has the
# date but not "every district".
FULL_COVER = 0.85


@dataclass(frozen=True)
class Finding:
    """What one rule says about one fact of the claim, from one sentence."""

    fact: str  # which fact of the claim: "number:40%" for a number, "statement" for the rest
    stance: str  # "supports" or "contradicts"
    reason: str


def compare(claim: str, cand: Candidate, pack_date: date) -> list[Finding]:
    """Everything the rules can say about the claim from this sentence. Empty = unknown."""
    c = extract_facts(claim, pack_date)
    s = extract_facts(cand.sentence.text, pack_date, cand.sentence.source.published_at)
    sid = cand.sentence.sentence_id
    if _other_period(c, s):
        return []  # "A year earlier it was 5.2 percent" says nothing about this year
    setting = _compare_setting(c, s, sid)
    if setting:
        return [setting]
    on_topic = cand.own >= OWN_TOPIC

    found = _compare_numbers(c, s, sid, on_topic)
    if not on_topic:
        return found
    text = cand.sentence.text
    # In order of strength: a sentence calling the claim false beats everything after it.
    statement = None
    if REJECTS.search(text) and not REJECTS.search(claim):
        statement = Finding("statement", "contradicts", f"{sid} says it was rejected or is false")
    elif c.negated != s.negated:
        said = "denies it" if s.negated else "says it is so"
        statement = Finding("statement", "contradicts", f'{sid} {said}: "{_short(text)}"')
    else:
        statement = _compare_dates(c, s, sid)
        if statement and statement.stance == "supports" and cand.own < FULL_COVER:
            statement = None
        same = cand.own >= 0.8 and _adds_nothing(c, s)
        if statement is None and c.direction and s.direction and c.direction != s.direction:
            statement = Finding(
                "statement",
                "contradicts",
                f'Claim says {c.direction}, {sid} says {s.direction}: "{_short(text)}"',
            )
        elif same and (statement is None or statement.stance == "supports"):
            # Nearly the same words and nothing in them disagrees: it is what the source says.
            statement = Finding("statement", "supports", f'{sid} says the same: "{_short(text)}"')
    return found + ([statement] if statement else [])


def _compare_setting(c: Facts, s: Facts, sid: str) -> Finding | None:
    """
    Where someone was, and when. "Petar Lund at the Varnholt TV studio last night, 19:40" vs
    "Petar Lund spoke on stage at a public rally in Rimstad from 19:00 to 20:30 on 17 December":
    the same person, the same day, the same time, two places: he can't have been in both.
    Needs all four in both sentences, so it never fires on a loose match.
    """
    people = c.names & s.names
    if not (people and c.times and s.times and c.places and s.places):
        return None
    days = [
        (cd, sd)
        for cd in c.dates
        for sd in s.dates
        if cd.start and sd.start and cd.start == cd.end == sd.start == sd.end
    ]
    times = [
        (ct, st) for ct in c.times for st in s.times if ct.start <= st.end and st.start <= ct.end
    ]
    if not days or not times:
        return None
    who = sorted(people)[0]
    (cd, sd), (ct, st) = days[0], times[0]
    c_place, s_place = c.places[0], s.places[0]
    if _same_place(c.places, s.places):
        return Finding(
            "setting", "supports", f"{sid} also puts {who} in {s_place} on {sd.text}, {st.text}"
        )
    return Finding(
        "setting",
        "contradicts",
        f'Claim puts {who} at "{c_place}" {_day(cd)} at {ct.text}; {sid} says {who} was in '
        f'"{s_place}" {_day(sd)}, {st.text}: one person, one time, two places',
    )


def _day(d) -> str:
    """ "last night (17 December 2026)", "on 17 December 2026" """
    full = f"{d.start.day} {d.start:%B %Y}"
    return f"on {d.text}" if d.text == full else f"{d.text} ({full})"


def _same_place(a: list[str], b: list[str]) -> bool:
    wa = {w.lower() for p in a for w in p.split()}
    wb = {w.lower() for p in b for w in p.split()}
    return bool(wa & wb)


def _adds_nothing(c: Facts, s: Facts) -> bool:
    """
    The sentence says what the claim says and no more: same negation, same direction, and no
    number the claim doesn't have. "Free for everyone over 65 and for children under 5" is not
    the same as "free for everyone": the numbers limit it.
    """
    claim_values = {n.value for n in c.numbers}
    return (
        c.negated == s.negated
        and c.direction == s.direction
        and all(n.value in claim_values for n in s.numbers)
    )


def _other_period(c: Facts, s: Facts) -> bool:
    """The sentence is only about a year the claim is not about ("Last year's festival")."""
    cy, sy = _years(c), _years(s)
    return bool(cy and sy and not cy & sy)


def _years(f: Facts) -> set[int]:
    return {
        d.start.year
        for d in f.dates
        if d.start
        and d.end
        and (d.start.month, d.start.day, d.end.month, d.end.day) == (1, 1, 12, 31)
    }


def _compare_numbers(c: Facts, s: Facts, sid: str, on_topic: bool) -> list[Finding]:
    """
    Each number of the claim against the sentence's numbers of the same unit. Plain numbers
    (no % or EUR) only count when the sentence itself is on topic: "12 buses" vs "8 votes" is no
    contradiction.
    """
    out = []
    for n in c.numbers:
        same_unit = [m for m in s.numbers if m.unit == n.unit]
        if not same_unit or (n.unit is None and not on_topic):
            continue
        hit = next((m for m in same_unit if _fits(n, m)), None)
        if hit:
            out.append(
                Finding(
                    f"number:{n.text}", "supports", f"Claim says {n.text}, {sid} says {hit.text}"
                )
            )
        else:
            said = " and ".join(m.text for m in same_unit)
            out.append(
                Finding(
                    f"number:{n.text}",
                    "contradicts",
                    f"Claim says {n.text}, {sid} says {said}: numbers differ",
                )
            )
    return out


def _fits(claim: Number, source: Number) -> bool:
    """
    Does the source's number satisfy the claim? "more than 40,000" fits 41,500. When both are
    limits ("free for everyone over 50" vs "over 65") the limits themselves must be the same.
    """
    a, b = source.value, claim.value
    if source.comparator != "=":
        return claim.comparator == source.comparator and math.isclose(a, b)
    if claim.comparator == ">":
        return a > b or (source.comparator == ">" and a >= b)
    if claim.comparator == ">=":
        return a >= b
    if claim.comparator == "<":
        return a < b or (source.comparator == "<" and a <= b)
    if claim.comparator == "<=":
        return a <= b
    return math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-9)


def _compare_dates(c: Facts, s: Facts, sid: str) -> Finding | None:
    """
    Dates of something opening / closing / starting. Same state, overlapping dates -> supports.
    Opposite states at the same time -> contradicts: "closes in January" while the source keeps
    it "open until the end of June 2027".
    """
    for cd in c.dates:
        if cd.ambiguous:
            return None  # never guessed: the verdict step sends it to a person
        for sd in s.dates:
            if sd.ambiguous or not (cd.start and sd.start):
                continue
            if c.direction and s.direction and c.direction != s.direction:
                source_from = sd.start if sd.relation != "until" else date.min
                if cd.relation == "until":
                    clash = sd.start <= cd.end  # "closed until Feb" vs "reopens 7 Jan"
                else:
                    clash = source_from <= cd.start <= sd.end
                if clash:
                    return Finding(
                        "statement",
                        "contradicts",
                        f'Claim says {c.direction} "{cd.text}", {sid} says {s.direction} '
                        f'"{sd.text}": dates conflict',
                    )
            elif c.direction == s.direction:
                if cd.start <= sd.end and sd.start <= cd.end:
                    return Finding(
                        "statement", "supports", f'Claim says "{cd.text}", {sid} says "{sd.text}"'
                    )
                # The same thing happening, on another date: "from March" vs "from February".
                return Finding(
                    "statement",
                    "contradicts",
                    f'Claim says "{cd.text}", {sid} says "{sd.text}": dates differ',
                )
    return None


def _short(text: str, n: int = 90) -> str:
    return text if len(text) <= n else text[: n - 1].rstrip() + "…"

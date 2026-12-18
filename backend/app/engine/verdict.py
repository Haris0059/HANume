"""
Guards + verdict. For each claim: which sentence decides each fact, whether it may decide
(anonymous websites never do on their own), and the verdict with its reasons. Then one verdict
for the whole check, and whether a person has to look.

Guards:
- every sentence ID comes from the index, never from the AI: an unknown ID is dropped
- anonymous websites are shown, marked "not counted", and never decide
- an ambiguous date ("04/03") is never guessed: the claim goes to a person
- nothing decides -> "no_evidence", and a person looks
"""

import re
from dataclasses import dataclass, field
from datetime import date

from app.engine.facts import find_dates
from app.engine.match import OWN_TOPIC, Candidate, Finding, Index, compare, retrieve

# A source saying what it could NOT check: "Our reporters have not seen the original video file
# and cannot say how it was made." Shown with a claim nobody confirms, never as a stance.
CANNOT_VERIFY = re.compile(
    r"\b(cannot|can't|could not|couldn't|unable to)\s+(say|confirm|verify|check|tell)\b"
    r"|\bhave not (seen|verified|confirmed)\b|\bnot (been )?(verified|confirmed)\b",
    re.IGNORECASE,
)


@dataclass(frozen=True)
class Evidence:
    sentence_id: str
    stance: str  # supports / contradicts
    counted: bool  # False for anonymous websites: shown, never decides
    reason: str
    decided_by: str  # rules / ai
    score: float  # how well the sentence matched the claim


@dataclass
class ClaimVerdict:
    claim: str
    verdict: str  # supported / contradicted / no_evidence
    evidence: list[Evidence]
    reasons: list[str]
    unclear: str | None = None
    # Sentences on the claim's topic the rules could not decide: what the AI may look at.
    undecided: list[Candidate] = field(default_factory=list)


def judge_claim(claim: str, index: Index, pack_date: date) -> ClaimVerdict:
    """The rules' verdict on one claim. Undecided candidates are kept for the AI step."""
    ambiguous = [d for d in find_dates(claim, pack_date) if d.ambiguous]
    if ambiguous:
        text = ambiguous[0].text
        return ClaimVerdict(
            claim,
            "no_evidence",
            [],
            [f'The date "{text}" can be read two ways, so it was not guessed'],
            unclear=f'Date "{text}" is ambiguous (day/month or month/day?)',
        )

    candidates = retrieve(claim, index)
    if not candidates:
        return ClaimVerdict(claim, "no_evidence", [], ["No source sentence is about this claim"])

    counted: list[tuple[Candidate, list[Finding]]] = []
    evidence: list[Evidence] = []
    undecided: list[Candidate] = []
    for cand in candidates:
        findings = compare(claim, cand, pack_date)
        if not cand.sentence.publisher.counts_as_evidence:
            for f in findings:
                name = cand.sentence.publisher.name
                why = f"{f.reason} ({name} is an anonymous website: not counted)"
                evidence.append(
                    Evidence(cand.sentence.sentence_id, f.stance, False, why, "rules", cand.score)
                )
            continue
        if findings:
            counted.append((cand, findings))
        elif cand.own >= OWN_TOPIC:
            undecided.append(cand)

    # Each fact of the claim is decided by the sentence that matches the claim best and says
    # something about that fact. "40%" by the sentence with a percentage in it, the rest of the
    # statement by the closest sentence.
    best: dict[str, tuple[Candidate, Finding]] = {}
    for cand, findings in counted:
        for f in findings:
            if f.fact not in best or (cand.own, cand.score) > (
                best[f.fact][0].own,
                best[f.fact][0].score,
            ):
                best[f.fact] = (cand, f)
    chosen: dict[str, Evidence] = {}
    for cand, f in best.values():
        sid = cand.sentence.sentence_id
        if sid in chosen and chosen[sid].stance == "contradicts":
            continue  # one sentence, two facts: show the disagreement
        chosen[sid] = Evidence(sid, f.stance, True, f.reason, "rules", cand.score)

    decided = list(chosen.values())
    reasons = [e.reason for e in decided]
    if any(e.stance == "contradicts" for e in decided):
        verdict = "contradicted"
    elif decided:
        verdict = "supported"
    else:
        verdict = "no_evidence"
        if evidence:
            reasons.append("Only an anonymous website speaks to this; it does not count on its own")
        else:
            reasons.append("No published sentence confirms or denies this")
    unclear = _cannot_verify(candidates) if verdict == "no_evidence" else None
    return ClaimVerdict(
        claim, verdict, decided + evidence, reasons, unclear=unclear, undecided=undecided
    )


def _cannot_verify(candidates: list[Candidate]) -> str | None:
    """A trusted page about the claim that says what it couldn't check, quoted as it stands."""
    for cand in candidates:
        source = cand.sentence.source
        if not cand.sentence.publisher.counts_as_evidence:
            continue
        for i, text in enumerate(source.sentences):
            if CANNOT_VERIFY.search(text):
                who = cand.sentence.publisher.name
                return f'{who} could not check it ({source.source_id}#{i}): "{text}"'
    return None


def apply_ai(result: ClaimVerdict, answers: list[dict], allowed: set[str]) -> ClaimVerdict:
    """
    Add the AI's stances for claims the rules left open. Only sentence IDs we sent are kept
    (the AI can't invent a source); anonymous websites still don't count.
    """
    by_id = {c.sentence.sentence_id: c for c in result.undecided}
    added = []
    for a in answers:
        sid = a.get("sentence_id")
        if (
            sid not in allowed
            or sid not in by_id
            or a.get("stance") not in ("supports", "contradicts")
        ):
            continue
        why = f"AI read {sid}: {a.get('why', '').strip()}".rstrip(": ")
        added.append(Evidence(sid, a["stance"], True, why, "ai", by_id[sid].score))
    if not added:
        return result
    result.evidence = added + [e for e in result.evidence if not e.counted]
    result.reasons = [e.reason for e in added]
    result.verdict = (
        "contradicted" if any(e.stance == "contradicts" for e in added) else "supported"
    )
    return result


@dataclass(frozen=True)
class Overall:
    verdict: str  # supported / contradicted / mixed / no_evidence
    needs_review: bool
    review_reason: str | None


def overall(claims: list[ClaimVerdict], image_reasons: list[str]) -> Overall:
    """
    One verdict for the check. A person looks whenever something is open: a claim without
    evidence, an unclear claim, a decision only the AI made, or an edited image.
    """
    verdicts = {c.verdict for c in claims}
    if {"supported", "contradicted"} <= verdicts:
        verdict = "mixed"
    elif "contradicted" in verdicts:
        verdict = "contradicted"
    elif "supported" in verdicts:
        verdict = "supported"
    else:
        verdict = "no_evidence"

    why = list(image_reasons)
    open_claims = [c for c in claims if c.verdict == "no_evidence"]
    if not claims:
        why.append("No claim found to check")
    elif open_claims and len(open_claims) == len(claims):
        why.append("No published source confirms or denies this")
    elif open_claims:
        n = len(open_claims)
        why.append(f"{n} claim{'s' if n > 1 else ''} without evidence")
    why += [c.unclear for c in claims if c.unclear]
    if any(e.decided_by == "ai" for c in claims for e in c.evidence):
        why.append("Part of the verdict comes from the AI step")
    return Overall(verdict, bool(why), "; ".join(why) or None)

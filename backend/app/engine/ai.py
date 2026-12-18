"""
The one AI feature. Only for claims the rules leave open, and only with the sentences the rules
found on the claim's topic. Claude answers with sentence IDs and stances in a fixed JSON shape;
the IDs can only be the ones we sent (the schema lists them), and verdict.py checks them again.
Claude never writes a quote or a source: quotes are always loaded from the database by ID.

Every call is kept in Ai.calls so the API can store it in ai_calls: we can always show what the
model was asked and what it answered.
"""

import json
from dataclasses import dataclass

import anthropic

from app.engine.match import Candidate

MODEL = "claude-opus-5-5"

SYSTEM = """You check one claim against a few numbered sentences from published sources.

Use only these sentences, never your own knowledge. For each sentence that clearly supports or
clearly contradicts the claim, give its id, the stance, and one short sentence saying why, quoting
the words that decide it. Leave out sentences that do neither. If no sentence decides the claim,
return an empty list: "no evidence" is a good answer, a guess is not. If the claim is too vague to
judge, say why in "unclear"."""


@dataclass
class AiCall:
    """One request and its answer, for the ai_calls table."""

    step: str
    model: str
    prompt: str
    response: dict | None
    input_tokens: int | None
    output_tokens: int | None
    error: str | None


class Ai:
    def __init__(self, client: anthropic.Anthropic | None = None, model: str = MODEL):
        self.client = client or anthropic.Anthropic()
        self.model = model
        self.calls: list[AiCall] = []

    def ask(self, claim: str, candidates: list[Candidate]) -> list[dict]:
        """[{"sentence_id", "stance", "why"}] for the sentences that decide the claim."""
        ids = [c.sentence.sentence_id for c in candidates]
        lines = [
            f"{c.sentence.sentence_id} ({c.sentence.publisher.name}, "
            f"{c.sentence.source.published_at}): {c.sentence.text}"
            for c in candidates
        ]
        prompt = f"Claim: {claim}\n\nSentences:\n" + "\n".join(lines)
        schema = {
            "type": "object",
            "properties": {
                "decisions": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "sentence_id": {"type": "string", "enum": ids},
                            "stance": {"type": "string", "enum": ["supports", "contradicts"]},
                            "why": {"type": "string"},
                        },
                        "required": ["sentence_id", "stance", "why"],
                        "additionalProperties": False,
                    },
                },
                "unclear": {"type": ["string", "null"]},
            },
            "required": ["decisions", "unclear"],
            "additionalProperties": False,
        }
        call = AiCall("stance", self.model, prompt, None, None, None, None)
        self.calls.append(call)
        try:
            response = self.client.beta.messages.create(
                model=self.model,
                max_tokens=4000,
                system=SYSTEM,
                messages=[{"role": "user", "content": prompt}],
                output_config={
                    "effort": "low",
                    "format": {"type": "json_schema", "schema": schema},
                },
                # If the model declines, the API retries on a fallback model in the same call.
                betas=["server-side-fallback-2026-07-01"],
                fallbacks="default",
            )
        except anthropic.APIError as e:
            call.error = f"{type(e).__name__}: {e}"
            return []  # the claim stays open and goes to a person

        call.input_tokens = response.usage.input_tokens
        call.output_tokens = response.usage.output_tokens
        if response.stop_reason == "refusal":
            call.error = "refusal"
            return []
        text = next((b.text for b in response.content if b.type == "text"), "")
        try:
            data = json.loads(text)
        except json.JSONDecodeError:
            call.error = f"Not JSON: {text[:200]}"
            return []
        call.response = data
        return [d for d in data.get("decisions", []) if isinstance(d, dict)]

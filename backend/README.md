# Backend

**Owner:** Haris. Plan: [`docs/backend-plan.md`](../docs/backend-plan.md). API contract: [`docs/architecture.md`](../docs/architecture.md) section 6.

Python 3.12 · FastAPI 0.168 · psycopg 3 (plain SQL, no ORM) · Tesseract OCR · Claude API. Dependencies are managed with [uv](https://docs.astral.sh/uv/).

## Layout

```
app/
  main.py      starts the app (CORS, router, DB pool)
  config.py    settings from .env
  api.py       every endpoint, in one file
  models.py    JSON in/out = the contract with the frontend
  db.py        every SQL query, in one file
  auth.py      passwords, login tokens, roles, plan limit
  engine/      the checking engine. Start at check.py:
    check.py       one check, step by step (calls the rest)
    ocr.py         image -> words -> structure
    facts.py       text -> claims -> numbers, dates, negation
    match.py       claim -> source sentences -> supports / contradicts + reason
    ai.py          the one AI feature (fallback only)
    verdict.py     guards + final verdict
    image_diff.py  edited-image check
tests/         test_facts, test_match, test_pack (all 18 tips)
scripts/       run_pack.py -> results for docs/test-plan.md
storage/       uploads and overlays (gitignored)
```

Who calls whom: `api.py -> engine/ and db.py -> Postgres`. The engine never imports FastAPI.

## Run

```bash
cd backend
uv sync
uv run fastapi dev app/main.py        # http://localhost:8000, API docs at /docs
uv run pytest
```

Settings come from the repo's `.env` (see `.env.example`): `DATABASE_URL` must use your `POSTGRES_PORT`.
Demo login: `mina@courier.example` / `demo1234` (all demo users in `db/init/README.md`).

OCR needs Tesseract on the machine: `sudo apt install tesseract-ocr` (a Dockerfile will add it later).

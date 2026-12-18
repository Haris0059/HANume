# Backend

**Owner:** Haris. Plan: [`docs/backend-plan.md`](../docs/backend-plan.md). API contract: [`docs/architecture.md`](../docs/architecture.md) section 6.

Python 3.12 · FastAPI 0.168 · psycopg 3 (plain SQL, no ORM) · Tesseract OCR · Claude API. Dependencies are managed with [uv](https://docs.astral.sh/uv/).

## Layout

```
app/
  main.py          app, CORS, routers
  config.py        settings from .env
  db.py            Postgres pool
  deps.py          current user, roles, plan limit
  core/            security (bcrypt, JWT), errors
  routers/         HTTP endpoints: thin, no SQL, no checking logic
  schemas/         Pydantic request/response models = the contract with the frontend
  repositories/    ALL SQL, one file per table group
  pipeline/        the checking engine, pure logic, no HTTP:
                   ocr → layout → claims → normalize → retrieve → compare → ai_stance → guards → verdict
                   + image_diff
tests/             unit tests (normalize, compare) + all 18 sample-pack tips
scripts/run_pack.py  prints the results table for docs/test-plan.md
storage/           uploaded images and overlays (gitignored)
```

Who calls whom: `routers → pipeline / repositories → db`. The pipeline never imports FastAPI, so it can be tested on its own.

## Run (once the code exists)

```bash
cd backend
uv sync                               # creates .venv and installs everything
uv run fastapi dev app/main.py        # http://localhost:8000, API docs at /docs
uv run pytest
```

OCR needs Tesseract on the machine: `sudo apt install tesseract-ocr` (a Dockerfile will add it later).

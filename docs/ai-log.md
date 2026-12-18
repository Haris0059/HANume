# AI use log

Hand-in. Card rule: *"AI tools like ChatGPT and Copilot are allowed for building. Log every use.
Your team must understand and check its own work."*

Claude Code adds rows automatically through the `ai-log` skill (`.claude/skills/ai-log/SKILL.md`).
**Used ChatGPT, Copilot or anything else outside Claude Code?** Add a row yourself, or tell Claude
"log that I used ChatGPT for X".

Never delete or rewrite rows. To correct one, add a new row.

| When | Who | Tool | Area | What the AI did | Files | How it was checked | Human decision |
|---|---|---|---|---|---|---|---|
| 2026-12-18 | Haris0059 | Claude Code (Opus 5.5) | infra | Set up the repo: folders, Docker Postgres + Adminer, README, `.gitignore`, `.editorconfig` | `docker-compose.yml`, `README.md`, `.env.example`, `frontend/`, `backend/`, `docs/`, `db/init/` | Started Postgres + Adminer, ran `select version()`, Adminer returned HTTP 200 | accepted |
| 2026-12-18 | Haris0059 | Claude Code (Opus 5.5) | infra | Copied the team's `commit-message` skill into the repo | `.claude/skills/commit-message/SKILL.md` | Read by Haris | accepted |
| 2026-12-18 | Haris0059 | Claude Code (Opus 5.5) | research | Reviewed Card 1, suggested the stack, the image checks and image reading | — | Checked against the card; later changed after reading the sample pack (see team log D9, D13) | changed: web search and ELA dropped |
| 2026-12-18 | Haris0059 | Claude Code (Opus 5.5) | data | Committed the sample pack zip + unzip instructions | `data/sample-pack.zip`, `README.md`, `.gitignore` | Zip contents listed and text files read before committing | accepted |
| 2026-12-18 | Haris0059 | Claude Code (Opus 5.5) | docs | Read the sample pack + images; wrote architecture, team log and test plan with expected verdicts | `docs/architecture.md`, `docs/team-log.md`, `docs/test-plan.md` | Claude compared each expected verdict with `sources.json`; **team has not checked the expected verdicts yet** | pending review |
| 2026-12-18 09:20 | Haris0059 | Claude Code (Opus 5.5) | infra | Created the `ai-log` skill, this file and `CLAUDE.md` so every AI use gets logged | `.claude/skills/ai-log/SKILL.md`, `docs/ai-log.md`, `CLAUDE.md`, `docs/team-log.md`, `docs/README.md` | Read by Haris | pending review |
| 2026-12-18 09:22 | Haris0059 | Claude Code (Opus 5.5) | docs | Proposed the rules-first backend engine and wrote the backend plan; set the owners in the READMEs | `docs/backend-plan.md`, `docs/architecture.md`, `docs/team-log.md`, `README.md`, `frontend/README.md`, `backend/README.md` | Rule examples checked by Claude against `sources.json`; not yet read by the team | pending review |
| 2026-12-18 09:24 | Haris0059 | Claude Code (Opus 5.5) | docs | Removed pitch notes from the backend plan; set Nadza as docs/pitch owner | `docs/backend-plan.md`, `README.md`, `docs/README.md`, `docs/architecture.md`, `docs/team-log.md` | Read by Haris | accepted |
| 2026-12-18 09:31 | Haris0059 | Claude Code (Opus 5.5) | infra | Designed and wrote the DB schema (13 tables, 2 views), SQL seed for the sample pack, plans and demo users, and DB tests | `db/init/001_schema.sql`, `db/init/002_seed_sample_pack.sql`, `db/init/003_seed_app.sql`, `db/tests/*.sql`, `db/init/README.md`, `docker-compose.yml`, `README.md`, `docs/team-log.md` | Ran on a fresh DB: seed counts match the pack (8/10/28/18); 8 bad inserts rejected by constraints, 1 valid insert accepted; retrieval baseline: right sentence first for 12/17 text tips, right source for 17/17. **Haris to review tables** | pending review |
| 2026-12-18 09:39 | Haris0059 | — | infra | Correction to the 09:31 row: Haris reviewed and approved the DB schema | — | Reviewed by Haris (table groups explained) | accepted |
| 2026-12-18 09:42 | Haris0059 | Claude Code (Opus 5.5) | backend | Scaffolded the FastAPI backend: folders + stub files with a one-line purpose each, pyproject.toml (uv), lockfile | `backend/`, `.gitignore` | `uv lock` resolved all dependencies (78 packages); no code yet | pending review |
| 2026-12-18 09:45 | Haris0059 | Claude Code (Opus 5.5) | infra | Added Ruff (lint + format) and pre-commit hooks that run on every commit; wrapped the stub notes Ruff flagged | `.pre-commit-config.yaml`, `backend/pyproject.toml`, `backend/uv.lock`, `README.md`, `backend/**/*.py` | `pre-commit run --all-files` passes; a test commit with an unused import was blocked and auto-fixed, HEAD unchanged | pending review |
| 2026-12-18 09:48 | Haris0059 | Claude Code (Opus 5.5) | backend | Flattened the backend scaffold from 50 to 21 files: one api.py, models.py, db.py, auth.py; engine/ with 7 files | `backend/app/`, `backend/tests/`, `backend/scripts/`, `backend/README.md` | Ruff check + format pass | pending review |
| 2026-12-18 09:55 | Haris0059 | Claude Code (Opus 5.5) | backend | Checked a review note on CORS for the Chrome extension; fixed the plan to use allow_origin_regex | `docs/backend-plan.md`, `backend/app/main.py` | Test with FastAPI TestClient: wildcard in allow_origins -> 400 for the extension, regex -> 200; web app 200 in both | pending review |
| 2026-12-18 09:58 | Haris0059 | Claude Code (Opus 5.5) | research | Ran Tesseract 5.3.4 on the 5 sample images (raw vs inverted) to test the OCR plan | — (test script in scratchpad) | All claim text read correctly, mean confidence 90–95; inversion not needed (92.4 vs 92.8); header on green banner garbled, quote mark read as '66', 'from1' merge | accepted |
| 2026-12-18 09:59 | Haris0059 | Claude Code (Opus 5.5) | docs | Updated the docs for Tesseract OCR (results, edge cases), same-size pixel diff, CORS; fixed old pipeline/ paths to engine/ | `docs/architecture.md`, `docs/backend-plan.md`, `docs/team-log.md` | Numbers taken from the OCR and CORS test runs above | accepted |

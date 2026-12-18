# Team log

Hand-in: **every decision and the reason behind it**. AI tool use is in [`ai-log.md`](ai-log.md).
Add a row whenever you decide something. Newest at the bottom.

## Decisions

| # | Date / time | Decision | Why | Who |
|---|---|---|---|---|
| D1 | 2026-12-18 | Pick Card 1: FactCheck | Clear demo; the card's AI rules (cite evidence, say "no evidence", hand to a person) are the product itself; fits a 3-person split | Team |
| D2 | 2026-12-18 | Monorepo: `frontend/`, `backend/`, `docs/`, later `extension/` | One place to clone; the folders map to who works on what | Haris |
| D3 | 2026-12-18 | PostgreSQL 17 in Docker (`docker-compose.yml`) + Adminer | Same DB on every laptop with one command; nothing to install by hand | Haris |
| D4 | 2026-12-18 | Backend in Python + FastAPI | Quickest way to build an API; Pillow covers the image comparison | Team |
| D5 | 2026-12-18 | Frontend in React + Vite + TypeScript + Tailwind | Fast setup, looks good with little design time | Team |
| D6 | 2026-12-18 | Chrome extension (Manifest V3) with right-click menu + side panel | The card says the product ships "as a browser add-on"; checking happens where people see the claim | Team |
| D7 | 2026-12-18 | Login with email + password, JWT, roles `user` / `reviewer` | Needed for the extension and the review queue; Google OAuth in an extension needs a fixed extension ID + Google Cloud setup, too risky in 5 h | Team |
| D8 | 2026-12-18 | AI model: Claude `claude-sonnet-5-5` | Reads images (no separate OCR), returns structured JSON via forced tool calls | Team |
| D9 | 2026-12-18 | **No web search**: match claims only against `sources.json` | The sample pack is made up and says not to look online; the pack's rule is that every verdict rests on a sentence from `sources.json` | Team |
| D10 | 2026-12-18 | The AI returns **sentence IDs**, and the quote is loaded from the DB | The model can't invent or change a quote: an unknown ID is dropped by code | Team |
| D11 | 2026-12-18 | The verdict is computed by code, not by the AI | Results we can explain; the AI only says which sentence supports or contradicts what | Team |
| D12 | 2026-12-18 | Anonymous websites (TruthDrop, S-08) are shown but never decide a verdict | Sample pack rule: "an anonymous website doesn't count on its own" | Team |
| D13 | 2026-12-18 | Edited-image check = pixel diff against the source screenshot + text diff against source sentences. No ELA, no EXIF, no "AI-generated" detector | The sample images are PNG screenshots (ELA needs JPEG, PNG has no camera data); FC-302 is the S-02 page with numbers changed, so a direct comparison finds the edits exactly; AI-image detectors are unreliable | Team |
| D14 | 2026-12-18 | Ambiguous dates (e.g. `04/03`) go to review instead of being guessed | Card: never invent a date; say when something is unclear | Team |
| D15 | 2026-12-18 | Every AI call is stored in the `ai_calls` table | So we can explain every result (card: no result the team can't explain) | Team |
| D16 | 2026-12-18 | Sample pack committed as `data/sample-pack.zip`; the unzipped folder is gitignored | Everyone has the same data after `git pull`; avoids two copies in git | Haris |
| D17 | 2026-12-18 | Separate AI use log (`docs/ai-log.md`), filled by the `ai-log` skill + a `CLAUDE.md` rule | The card requires logging every AI use; logging automatically means nothing is forgotten under time pressure | Haris |
| D18 | 2026-12-18 | Roles: Haris = backend + Postgres (branch `haris`), Anel = frontend + extension, Nadza = docs, business plan, pitch | Split by skill; the API contract in `architecture.md` lets both work in parallel | Haris |
| D19 | 2026-12-18 | Our own checking engine (full-text search + rules for numbers, dates, negation, direction); AI only for reading images and as a fallback for the stance | Solving the problem ourselves is the point; rules give reasons a person can read; AI stays limited to where code can't do the job | Haris |
| D20 | 2026-12-18 | Status / verdict columns are TEXT + CHECK, not Postgres ENUMs | Values are easy to change during the hackathon; a bad value is still rejected | Haris |
| D21 | 2026-12-18 | Sample pack loaded by SQL in `db/init` (COPY + `pg_read_file`), not by a Python script | The DB is complete after `docker compose up`, with no backend needed; Anel can use it straight away | Haris |
| D22 | 2026-12-18 | Business rules enforced in the DB as well as in code: evidence must reference a real sentence (FK), a finished check must have a verdict, needs_review must have a reason, anonymous publishers have `counts_as_evidence = false` | A bug in the code can't store an invented source or an unexplained review | Haris |
| D23 | 2026-12-18 | Retrieval returns **sources**, then all their sentences are compared, not only the top sentence | Baseline test: search alone found the right sentence first for 12 of 17 text tips; FC-302 and FC-304 miss the sentence but find the right source (S-02, S-03) | Haris |
| D24 | 2026-12-18 | Ruff (lint + format) runs on every commit through pre-commit | Same style for everyone without discussing it; catches real bugs (unused / undefined names) before they reach the branch | Haris |
| D25 | 2026-12-18 | Images are read with **Tesseract OCR** + our own parsing, not Claude vision (replaces the image part of D8; Claude stays only for the stance fallback) | Tested on all 5 sample images: every claim line read correctly, mean confidence 90–95. Our own code can explain every result, and the AI stays limited to the one place code can't decide | Haris |
| D26 | 2026-12-18 | Pixel diff only between images of exactly the same size; no resizing | Resizing blurs pixels and creates false alarms; FC-302 and S-02 are both 900×900 | Haris |
| D27 | 2026-12-18 | CORS: exact web-app origin + `allow_origin_regex` for `chrome-extension://<id>` | A wildcard inside `allow_origins` is matched literally; tested: the extension got 400 with it, 200 with the regex | Haris |
| D28 | 2026-12-18 | Pixel diff: changed pixel = grey difference > 24; regions list changed words and, separately, words only pushed along the line ("moved") | Patch background differs by 8, glyphs up to 255, so 24 keeps letters and ignores tints. FC-302's wider "40%" shifts "from 1" 34 px: real pixel change, but not an edit, so the reviewer sees it as moved | Haris |

## AI tool use

Logged separately in [`ai-log.md`](ai-log.md) (card rule: log every use).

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
| D18 | 2026-12-18 | Web app and extension in **one** frontend project (`frontend/`), two Vite builds, shared `src/shared/` | Result card, login and API client are written once and look the same in the side panel and the web app | Anel |
| D19 | 2026-12-18 | Frontend runs on a **fake API** (`src/shared/api/fake.ts`) until the backend is ready; `VITE_API_URL` switches to the real one | Backend is not ready; the fake follows the same rules (quotes loaded by sentence ID, verdict by code, anonymous not counted, unknown → no evidence) and every result is labelled demo data | Anel |
| D20 | 2026-12-18 | Pricing: Free / Pro / Newsroom with monthly check limits; Newsroom gives the reviewer role. Prices and limits are **placeholders** in `frontend/src/shared/plans.ts` | Team decided to have pricing plans; the numbers still need the team's sign-off and the business plan | Anel (numbers: pending) |
| D21 | 2026-12-18 | Frontend pinned to Node-18-compatible versions (Vite 5, Tailwind 3, React 18) | Dev machine has Node 18.19; current Vite/Tailwind need Node 20+ | Anel |
| D22 | 2026-12-18 | The Free plan works **without logging in** (guest). Guests are counted by a random guest ID kept in the browser (`X-Guest-Id`); an account is only needed for history, upgrading and the review queue | Anel wants people to try it with no sign-up barrier; a guest ID needs no personal data. Downside: clearing browser storage resets the guest count. Acceptable for the hackathon | Anel |
| D23 | 2026-12-18 | When a user gives **text and an image** in the form, the frontend sends them as **two separate checks** and shows a result for each ("Your text" / "Your image"); this uses 2 checks of the plan | Before, the image was checked and the text was silently ignored. Separate checks keep both answers and are easy to explain; the form says so before you press Check. The API still accepts both in one request (FC-302 style) if we change our mind | Anel |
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
| D29 | 2026-12-18 | `POST /api/checks` takes multipart (`text`, `image`, `image_url`, `page_url`) and works without login (guest, `X-Guest-Id`) | That is what the frontend sends (frontend/README.md). Guest limits are not counted yet | Haris |
| D30 | 2026-12-18 | `image_url` (extension right-click) is refused with 422 for now; the web app uploads the file | Fetching any address the browser sends lets the server be pointed at internal addresses; needs an allow-list first | Haris |
| D31 | 2026-12-18 | Uploads and overlays saved under `backend/storage/` with random names, served at `/files`; links are absolute (`PUBLIC_URL`) | Web app and extension run on other origins, so a relative link would point at them | Haris |
| D32 | 2026-12-18 | Backend plans = Nadza's list (D20, D21): Free €0 (10 checks/day, 3 of them images), Pro €4.99/month (300), Newsroom €249/month (3,000, 5 seats), School €390/year (no check limit set yet). DB and `frontend/src/shared/plans.ts` hold the same list | The DB (Free/School/Newsroom) and the frontend (Free/Pro/Newsroom) disagreed, so choosing Pro failed. Haris picked Nadza's list. Prices are still assumptions | Haris |
| D33 | 2026-12-18 | Checks are saved (`checks`, `check_claims`, `image_findings`); guests too, with `guest_id` instead of a user. Usage counts per organisation (or guest) in the plan's period; 402 when used up. Review queue = checks of your organisation that need review and have no review yet | History, review queue and limits need saved checks; limits per organisation because the organisation pays | Haris |
| D34 | 2026-12-18 | Review decisions = the frontend's: `confirm`, `change_verdict` (note required), `send_to_reporter` | The old `confirm`/`override` + new verdict did not match what the review screen sends | Haris |
| D35 | 2026-12-18 | Pixel diff blurs both images by 1 px before comparing | Tested on new data: a genuine screenshot re-saved as JPEG (as chat apps do) lit up in 31 places. With the blur: 0 at JPEG quality 70/50/30, real edits still found | Haris |

## AI tool use

Logged separately in [`ai-log.md`](ai-log.md) (card rule: log every use).

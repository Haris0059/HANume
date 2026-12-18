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
| D18 | 2026-12-18 | Pricing: Free add-on; Classroom €39/teacher or €390/school/yr; Newsroom €249/mo (5 seats, 3,000 checks); API €0.04/check | Newsrooms are the main buyer (they own the tip line and pay for mistakes); free add-on brings users; prices are starting assumptions to test with pilots | Nadza (pending team) |
| D19 | 2026-12-18 | Pitch demo = FC-302 edited screenshot + one "no evidence" claim | FC-302 shows all three strengths at once (exact quote, number mismatch, edited image); "no evidence" proves we don't guess | Nadza (pending team) |
| D20 | 2026-12-18 | Paid plans: **Newsroom** tiered subscription (~€249/month, 5 seats, 3,000 checks; extra seats/checks paid) + **School** site licence (~€390/school/year, all teachers, teacher trial first). Replaces the pricing in D18; API plan dropped for now | Both customers are organisations that pay the way they already buy: newsrooms monthly, schools yearly. Two plans are easy to explain in a 4-minute pitch. Free add-on for individuals still open | Team |
| D21 | 2026-12-18 | B2C freemium: **Free** (10 checks/day, 3 image checks) + **Pro** (~€4.99/month, 300 checks/month). Together with D20: B2C = Free + Pro, B2B = Newsroom + School | The card targets everyday users and a browser add-on; a free plan brings users, the daily limit caps our AI cost per user and gives a reason to upgrade (Spotify model) | Nadza (pending team) |
| D22 | 2026-12-18 | B2B pricing changed: **Newsroom** €249/month up to 10 seats; **Enterprise** €29/seat/month for 11+ seats, yearly contract; **Education** (schools + universities) €499/year per school or university faculty, yearly only. Replaces the B2B prices in D20 | Team wanted a newsroom cap of 10 and per-seat pricing above it; €29/seat is just above the Newsroom per-seat price (€24.90), so growing teams never pay less. Education is yearly because schools/universities buy per academic year; a €150/month option would cost more than 3× the yearly price | Team (prices suggested by Claude) |

## AI tool use

Logged separately in [`ai-log.md`](ai-log.md) (card rule: log every use).

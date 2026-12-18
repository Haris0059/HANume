# Frontend: web app + Chrome extension

**Owner:** Anel

One React + Vite + TypeScript + Tailwind project builds **both**:

| What | Entry | Build output |
|---|---|---|
| Web app (login, new check, history, review queue, plans) | `index.html` → `src/web/` | `dist/` |
| Chrome extension (MV3: right-click menu + side panel) | `sidepanel.html` → `src/extension/` | `dist-extension/` |

Shared code (API client, login, result card, check form, plans) is in `src/shared/`.

## Run

Needs Node 18+ (versions are pinned to work on Node 18: Vite 5, Tailwind 3, React 18).
The fake API reads `data/sample-pack/`, so unzip it first (see the root README).

```bash
cd frontend
npm install
npm run dev          # web app → http://localhost:5173
npm run dev:ext      # builds the extension into dist-extension/ and rebuilds on save
```

Load the extension: `chrome://extensions` → turn on **Developer mode** → **Load unpacked** → pick `frontend/dist-extension/`.
After a rebuild, press the reload icon on the extension card. Then select text or right-click an image on any page →
**Check with FactCheck**, or click the toolbar icon to open the side panel.

## Fake API (until the backend is ready)

With `VITE_API_URL` empty (the default) the app uses `src/shared/api/fake.ts`:

- Quotes are loaded from `sources.json` by sentence ID, like the real backend. Nothing is typed in by hand.
- It recognises the 18 sample tips (by text, or by image file name such as `FC-302.png`). Anything else
  → `no_evidence` + needs review. It never guesses.
- The stances per tip come from `docs/test-plan.md` "Expected" (still to be checked by the team).
- Results carry `demo: true` and the UI shows a **Demo mode** banner and a **demo data** tag.
- Accounts and checks live in the browser (localStorage / `chrome.storage.local`); the web app and the
  extension each have their own. Demo reviewer: `editor@courier.example` / `factcheck`.

Switch to the real backend: create `frontend/.env.local` with `VITE_API_URL=http://localhost:8000`.
If the backend runs on another port, also update `host_permissions` in `extension-public/manifest.json`.

| Env var | Default | What |
|---|---|---|
| `VITE_API_URL` | empty = fake API | Backend base URL |
| `VITE_WEB_URL` | `http://localhost:5173` | Where the extension opens History / Plans |

## What the frontend expects from the backend

Everything in `docs/architecture.md` section 6, plus these additions for pricing and guests.

**Guests (no login) use the Free plan.** The frontend sends no `Authorization` header but an
`X-Guest-Id: <uuid>` header (a random ID stored in the browser). `POST /api/checks` must accept that and count
the check against the Free plan limit for that guest ID. History, review and plan changes still need a login.


| Method | Path | Body / result |
|---|---|---|
| — | `User` objects (`/auth/login`, `/auth/register`, `/auth/me`) | also `plan` (`free`/`pro`/`newsroom`/`enterprise`/`school`; `school` is shown as Education), `period` (`day` for Free, `month` otherwise), `checks_used` (in that period), `checks_limit` (null = no limit), `image_checks_used`/`image_checks_limit` (Free: 3 a day) |
| POST | `/api/checks` | multipart: `text`, `image` (file), `image_url`, `page_url`. Auth: Bearer token **or** `X-Guest-Id`. **402** with `{detail}` when the monthly limit is used up |
| GET | `/api/usage` | Bearer token or `X-Guest-Id` → `{plan, period, checks_used, checks_limit, image_checks_used, image_checks_limit}` (guests: always `free`) |
| GET | `/api/plans` | list of `{id, name, price_eur, billing_period, checks_limit, image_checks_limit, limit_period, reviewer_seats, has_review_queue, for_who, features[]}`. The UI takes prices and limits from here and the wording from `src/shared/plans.ts` (business plan); plans missing here are still shown |
| POST | `/api/billing/plan` | `{plan}` → updated `User`. Only Free, Pro and Newsroom; Enterprise and Education are sold by invoice, so the page shows a note instead. No real payment in the hackathon |
| GET | `/api/checks/{id}` | also `created_at`, `input_text`, `image_url`, `review` (`{decision, note, reviewer_email, created_at}` or null) |
| POST | `/api/checks/{id}/review` | `{decision: "confirm" \| "change_verdict" \| "send_to_reporter", note}` |

Errors: FastAPI's `{"detail": "..."}`; the message is shown to the user as-is. 401 logs the user out.
Exact types: `src/shared/types.ts`.

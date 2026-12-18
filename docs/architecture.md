# Architecture: FactCheck

> Card 1 of the Burch SaaS Hackathon. Checks claims, quotes and screenshots before people share them:
> it finds the source and the exact sentence, or says there is none.
> Every decision below has its reason in [`team-log.md`](team-log.md).

## 1. What we build (scope for 5 hours)

| Must have | Nice to have, if time is left |
|---|---|
| Check a typed or pasted claim against the sample sources | Sign in with Google |
| Read text and claims from an image (screenshot, quote card) | Image fingerprints ("this image was checked before") |
| Find **edited screenshots** by comparing them with the source screenshot | Grouping duplicate tips (FC-305 / FC-306) |
| Verdict + exact source sentence, or "no evidence" | Searching more than 10 sources (full-text search / embeddings) |
| Chrome extension: right-click text/image → result in side panel | |
| Login (email + password) for the extension and the web app | |
| Web app: history + **review queue** where a person decides | |

**Not in scope:** web search, "is this AI-generated" detection, and proving that an image is fake.
The sample pack's sources are made up and offline, and image *signals* go to a person.

## 2. Overview

```
 Chrome extension (MV3)                    Web app (React + Vite)
  right-click text / image                  login · history · review queue
  side panel: login + result card           (teacher / newsroom editor)
            \                                  /
             \  HTTPS + Authorization: Bearer <JWT>
              v                              v
 ┌─────────────────────── FastAPI backend (Python) ───────────────────────┐
 │ /auth/*      register, login → JWT                                     │
 │ /api/checks  pipeline:                                                 │
 │   1. Read image (Tesseract OCR) → words + boxes + structure [code]     │
 │   2. Split the tip into separate claims                     [code]     │
 │   3. Match claims to sentences: search + rules,             [code]     │
 │      AI only for pairs the rules can't decide               [AI]       │
 │   4. Guards: IDs exist, publisher rules, numbers, dates     [code]     │
 │   5. Image check: pixel diff vs source screenshot +         [code]     │
 │      text diff vs source sentences                                     │
 │   6. Final verdict + needs_review                           [code]     │
 │ every AI call → ai_calls table (prompt, model, output)                 │
 └────────────────────────────────┬───────────────────────────────────────┘
                                  v
                    PostgreSQL 17 (Docker, docker-compose.yml)
                    seeded from data/sample-pack/
```

## 3. Stack

| Part | Choice |
|---|---|
| Backend | Python 3.12, FastAPI, psycopg 3, Pillow, PyJWT, bcrypt, uv, Ruff |
| OCR | Tesseract 5 (`pytesseract.image_to_data`: words, boxes, confidence) |
| AI | Claude API: `claude-sonnet-5-5`, forced tool calls for JSON. Only the stance fallback (and an optional OCR second opinion). **No web search** |
| Frontend | React + Vite + TypeScript + Tailwind |
| Extension | Chrome Manifest V3: context menu + side panel, token in `chrome.storage.local` |
| Database | PostgreSQL 17 in Docker (local, one per developer) |
| Auth | Email + password, bcrypt hashes, JWT; roles `user` / `reviewer` |

## 4. The pipeline in detail

### 4.1 Input
`POST /api/checks` takes `text` and/or an `image` (upload) or `image_url` (from the extension).
Text and image can both be present, as in FC-302: "Bus fares are going up 40% in January!!" plus a screenshot.

### 4.2 Read the image (Tesseract OCR, our own code)
`pytesseract.image_to_data` gives every word with its box and confidence. Our code then:
- **Finds the source:** the URL line is matched to `sources.url` (FC-302 → S-02), else the domain to `publishers.website`.
- **Drops noise:** phone status line (`09:41 4G 82%`), social counters (`128 replies …`), the quote mark (read as `66`).
- **Quote cards:** splits the quote from the signature (name + title) for the person check.
- **Confidence:** mean word confidence → `checks.ocr_confidence`; low confidence → finding `low_ocr_confidence` + review.

Tested on the 5 sample images: all claim text read correctly, mean confidence 90–95. Claude vision is only an
optional second opinion when OCR confidence is low.

### 4.3 Match claims to sources: rules first, AI as fallback

Our own engine first: Postgres full-text search finds candidate sentences, then rules compare numbers,
dates, negation and direction words (see [`backend-plan.md`](backend-plan.md)). The AI below is only asked
about candidates the rules can't decide.

The sample pack is small (10 sources, about 30 sentences), so **all sentences go into the prompt with IDs**
(`S-02#1`). Claude must answer with a forced tool call:

```json
{ "claims": [
  { "claim": "Bus fares go up 40% in January",
    "evidence": [ { "sentence_id": "S-02#1", "stance": "contradicts" } ],
    "unclear": null } ] }
```

The model **returns only IDs and a stance.** The quote shown to the user is loaded from the database by ID,
so the model cannot invent or change a quote. Unknown IDs are dropped.

### 4.4 Guards (plain code, no AI)
| Rule (card / sample pack) | How code enforces it |
|---|---|
| Never invent a source | Only sentence IDs that exist in `source_sentences` are kept |
| Anonymous websites don't count alone | Evidence from `kind = 'anonymous website'` (TruthDrop, S-08) is shown but never decides a verdict |
| Never invent a number | Every number in the explanation must appear in the claim or in a cited sentence; otherwise the explanation is replaced by the plain quotes |
| Never invent a date / say when unclear | Ambiguous dates like `04/03` → `needs_review` with reason "date format ambiguous" |
| "No evidence" instead of guessing | No surviving evidence → verdict `no_evidence` |
| Hand the case to a person | `needs_review = true` for `no_evidence`, `mixed`, any `unclear`, any image finding |

### 4.5 Verdicts
`supported` · `contradicted` · `mixed` (a tip with several claims and different outcomes, e.g. FC-309) · `no_evidence`.
The verdict is **computed by code** from the stances of the evidence that survives the guards.

### 4.6 Edited image check (plain code)
1. **Pixel diff against the source screenshot.** If the image shows a URL or publisher that matches a source with an
   `image` (S-02 → `source-images/S-02.png`), resize both images to the same size and compare them with
   `ImageChops.difference`. The changed regions become red boxes on a copy of the image.
   FC-302 lights up exactly at "40%", "2.80" and "40 percent".
2. **Text diff against source sentences.** Compare the transcript with the matched source sentences (word-level diff).
   Changed words and numbers are shown, e.g. FC-311 "We will **close three** library branches" vs
   S-01#3 "We will **not close a single** library branch".
3. The result is shown as **findings** ("3 regions differ from the published page"), never as "FAKE".
   Any finding → `needs_review`.

ELA and EXIF are not used: the sample images are PNG screenshots with no camera data (see team log).

## 5. Data model

```
publishers       (publisher_id PK, name, kind, website)
sources          (source_id PK, publisher_id FK, published_at, title, url, image_path)
source_sentences (sentence_id PK "S-02#1", source_id FK, position, text)

users            (id PK, email UNIQUE, password_hash, role 'user'|'reviewer', created_at)

checks           (id PK, user_id FK, tip_id NULL  -- e.g. FC-302 when run from the pack
                  , input_text, image_path, channel, transcript, status 'done'|'error'
                  , verdict, needs_review, review_reason, created_at)
check_claims     (id PK, check_id FK, claim_text, verdict, unclear)
evidence         (id PK, check_claim_id FK, sentence_id FK, stance 'supports'|'contradicts', counted BOOL)
image_findings   (id PK, check_id FK, kind 'pixel_diff'|'text_diff', detail, overlay_path)
reviews          (id PK, check_id FK, reviewer_id FK, decision, note, created_at)
ai_calls         (id PK, check_id FK, step, model, prompt, output_json, created_at)
```

`ai_calls` lets us explain any result: we can show exactly what the model was asked and what it answered.

## 6. API

| Method | Path | Auth | What it does |
|---|---|---|---|
| POST | `/auth/register` | — | email, password → user |
| POST | `/auth/login` | — | → `{ token, user }` |
| GET | `/auth/me` | user | current user |
| POST | `/api/checks` | user | `text` and/or `image` / `image_url` → full result (below) |
| GET | `/api/checks` | user | own history; reviewers can filter `?needs_review=true` |
| GET | `/api/checks/{id}` | user | one result |
| POST | `/api/checks/{id}/review` | reviewer | `{ decision, note }` |
| GET | `/api/sources` | user | sources + sentences (for showing context) |

Result of `POST /api/checks`:
```json
{
  "id": 42,
  "verdict": "contradicted",
  "needs_review": true,
  "review_reason": "Image differs from the published page",
  "transcript": "Single fares rise 40% from 1 January ...",
  "claims": [{
    "claim": "Bus fares go up 40% in January",
    "verdict": "contradicted",
    "reasons": ["Claim says 40%, S-02#1 says 4 percent: numbers differ"],
    "evidence": [{
      "sentence_id": "S-02#1", "stance": "contradicts", "counted": true,
      "quote": "This is a rise of 4 percent.",
      "source": { "title": "Single fares rise 4% from 1 January",
                  "publisher": "Varnholt Transit Authority", "kind": "public body",
                  "url": "https://transit.varnholt.example/news/fares-2027", "published_at": "2026-11-25" }
    }]
  }],
  "image_findings": [{ "kind": "pixel_diff", "detail": "3 regions differ from S-02.png",
                       "overlay_url": "/files/overlays/42.png" }]
}
```

## 7. Repo layout (planned)

```
backend/    app/main.py, app/auth.py, app/pipeline/{read_image,match,guards,image_diff}.py, scripts/seed.py
frontend/   one Vite project: web app (src/web) + Chrome extension (src/extension, builds to dist-extension/),
            shared code in src/shared (API client, result card, login, plans)
backend/    app/{main,api,models,db,auth,config}.py, app/engine/{check,ocr,facts,match,ai,verdict,image_diff}.py
frontend/   React web app (login, history, review queue)
extension/  manifest.json, background.js, sidepanel.html/js
data/       sample-pack.zip (unzip → data/sample-pack/)
docs/       architecture.md, team-log.md, test-plan.md, business plan, pitch
```

## 8. Open questions
- Sign in with Google: needed, or is email + password enough? (Currently email + password.)
- Does the hackathon provide Anthropic API credits?

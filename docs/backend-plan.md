# Backend plan (Haris)

> Branch: `haris`. Owner: Haris (backend + Postgres). The frontend (Anel) builds against the API in
> `architecture.md` section 6, so keep that JSON shape stable and tell Anel before you change it.

## The idea: solve the problem, don't just call an API

Sending the claim to an LLM and printing its answer is the easy, weak version: we couldn't explain it,
and it can invent things. We build our **own checking engine** and use AI only where code really can't do
the job (a last resort for the stance; images are read with our own OCR).

```
claim
  │
  ├─ 1. Normalise    our code: lowercase, numbers, dates, negation, direction words
  ├─ 2. Retrieve     Postgres full-text search + trigram → top candidate sentences (with scores)
  ├─ 3. Compare      our rules: numbers, dates, negation, direction → supports / contradicts / unknown
  ├─ 4. AI fallback  only for candidates the rules call "unknown"; AI returns sentence ID + stance
  ├─ 5. Guards       IDs exist, anonymous sources don't decide, no new numbers, ambiguous dates → review
  └─ 6. Verdict      code → supported / contradicted / mixed / no_evidence + a list of reasons
```

Every result carries **reasons a person can read**, produced by our code:
- `Claim says 40%, S-02#1 says 4 percent → numbers differ`
- `Claim says "closes in January", S-01#4 says "open until the end of June 2027" → dates conflict`
- `Only evidence is S-08 (anonymous website) → not counted`

## The pieces, with sample-pack cases that prove them

### 1. Normalise (`engine/facts.py`)
Pull structured facts out of a sentence. The same function runs on claims and on source sentences.
- **Numbers with units:** `40%` = `40 percent`; `EUR 2.08`; `41,500`; `12`; `EUR 3 million` = 3,000,000.
- **Comparators:** `more than 40,000` → `> 40000`; `up to` / `at least` / `over`.
- **Dates**, resolved against the pack date **2026-12-18**: `January` → 2027-01; `this year` → 2026;
  `4 March 2027`; `until the end of June 2027` → open until 2027-06-30. `04/03` → **ambiguous**, flagged and never guessed.
- **Negation:** `not`, `no`, `never`, `does not`, `there are no plans`.
- **Direction words:** up / rise / more / increase vs down / fall / fewer / cut / close.

### 2. Retrieve (`engine/match.py`)
- Table `source_sentences` with a `tsvector` column + GIN index, plus `pg_trgm` for fuzzy matches.
- Query: `ts_rank` + `similarity()`; take the top 5 candidates above a threshold.
- Nothing above the threshold → **no_evidence**. That's the honest answer, and no AI is needed for it.
- Explainable: store which words matched.

### 3. Compare (`engine/match.py`): the core of the engine
| Rule | Sample case | Result |
|---|---|---|
| Same quantity, different number | FC-302 "40%" vs S-02#1 "4 percent" | contradicts |
| Number satisfies the comparator | FC-316 "> 40,000" vs S-10#0 "41,500" | supports |
| Same numbers | FC-301 "EUR 2.08" vs S-02#0 | supports |
| Date conflict | FC-317 "closes in January" vs S-01#4 "open until end of June 2027" | contradicts |
| Negation flips | FC-312 "contains mercury" vs S-06#1 "does not contain mercury" | contradicts |
| Direction conflict | FC-304 "fewer people have jobs" vs S-03#2 "people in work rose" | contradicts |
| Can't decide | anything else | unknown → step 4 |

### 4. AI fallback (`engine/ai.py`)
- Only for "unknown" candidates. Send the claim + **only those candidate sentences with IDs**.
- Forced tool call returns `{sentence_id, stance, unclear}`. The code checks the IDs (step 5).
- Log every call in `ai_calls`.
- Track how often it's needed (rules decided / AI helped / went to a person). It shows where the rules are still weak.

### 5. Splitting multi-claim tips
FC-309 "12 electric buses **and** free bus travel for students" → two claims → `mixed`.
Start with a rule (split on "and" or ";" when both halves contain a verb or number); use AI only if that fails.

### 6. Images (`engine/ocr.py`, `engine/image_diff.py`)
- **Reading: Tesseract OCR**, `image_to_data` (words + boxes + confidence). Tested on all 5 images (Tesseract 5.3.4):

  | Image | Mean conf | Notes |
  |---|---|---|
  | FC-302 | 94.7 | All claim lines correct ("rise 40%", "EUR 2.80", "40 percent") |
  | FC-307 | 90.2 | All correct; only the social counters are low confidence |
  | FC-310 / FC-311 | 92.4 / 92.1 | Dark cards read fine **without** inverting (inverted: 92.8 / 92.5, same text) |
  | S-02 | 95.2 | All correct |

  Things the code must handle (seen in the output):
  - white-on-green header is garbled ("nholt T t Authority") → take the publisher from the **URL line**, not the header
  - quote mark `“` is read as `66` → drop it
  - "from 1" came out as "from1" → number extraction must cope with digits stuck to words
  - phone status line (`09:41 4G 82%`) and social counters (`128 replies 412 reposts …`) → drop them
  - inverting dark images is optional: cheap, harmless, but not needed for the sample pack
- **Finding the source screenshot:** match the OCR'd URL to `sources.url` (FC-302 → S-02 exactly); fall back to
  the domain in `publishers.website`.
- **Pixel diff only when the sizes match exactly** (FC-302 and S-02 are both 900×900). Never resize: it blurs
  pixels and creates false alarms. Different size → skip, use the text diff only.
  `ImageChops.difference` → threshold → merge nearby pixels into boxes → red overlay → which OCR words fall inside.
  FC-302 vs S-02.png must light up "40%", "2.80" and "40 percent". S-02.png against itself must show 0 regions.
- **Bonus clue:** the edited text in FC-302 lost its punctuation ("EUR 2.08," → "EUR 2.80", "4 percent." →
  "40 percent"): the pasted patches cut it off. The text diff shows those spots as well.
- **Quote cards** (FC-310/311): the transcript quote vs the source sentence for the same person → word-level diff.

## Order of work (about 4 hours)

| Step | Time | Done when |
|---|---|---|
| 0 | 15 min | FastAPI skeleton; `/api/checks` returns **fixed mock JSON** → tell Anel he can start |
| 1 | 30 min | Schema in `db/init/001_schema.sql` + `scripts/seed.py` loads the sample pack |
| 2 | 30 min | Auth: register / login / JWT / roles |
| 3 | 45 min | Normalise + retrieve + compare for numbers → FC-301, 302, 315, 316 pass |
| 4 | 30 min | Negation, direction, dates → FC-304, 312, 317, 308 (review) pass |
| 5 | 30 min | Verdict + guards + reasons, real `/api/checks` → swap out the mock |
| 6 | 30 min | Images: Tesseract OCR + parsing + pixel diff → FC-302, 307, 310, 311 |
| 7 | 30 min | AI fallback for "unknown" + test runner over all 18 tips → fill `test-plan.md` |

**Tests first:** turn the 18 rows of `test-plan.md` into `pytest` cases at step 3 and run them after every change.
The score (e.g. 15/18 → 17/18) goes straight into the testing hand-in.

## Contract with Anel
- Response shape: `architecture.md` section 6. Add `reasons: string[]` to each claim (new, tell Anel).
- CORS in `main.py`: `allow_origins=["http://localhost:5173"]` (Vite) **plus**
  `allow_origin_regex=r"^chrome-extension://[a-p]{32}$"` (any extension ID). A wildcard such as
  `"chrome-extension://*"` inside `allow_origins` does **not** work: it is matched literally and the
  extension's requests fail with 400 (tested). Once Anel's extension ID is fixed, replace the regex with that exact ID.
  Note: requests from the extension's background worker / side panel to a URL in `host_permissions` skip CORS
  in Chrome anyway; the regex covers everything else (e.g. content scripts).
- Run on `http://localhost:8000`; the API docs at `/docs` (FastAPI) are what Anel reads.

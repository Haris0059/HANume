# Test plan and results

Hand-in: **short results from our own testing**.
Run every tip in `data/sample-pack/claims.csv` through the app and fill in the **Got** and **OK?** columns.

"Expected" is our own reading of `sources.json`. Check it as a team before using it as the answer key.
Pack date: **18 December 2026**.

## Sample pack tips

| Tip | Claim (short) | Image | Expected | Key evidence | What it tests | Got | OK? |
|---|---|---|---|---|---|---|---|
| FC-301 | Bus ticket EUR 2.08 from January | — | supported | S-02#0 | Simple match | supported (S-02#0) | ✅ |
| FC-302 | Bus fares up 40% | FC-302.png | contradicted + **edited image** | S-02#1 "rise of 4 percent"; pixel diff vs S-02.png at 40% / 2.80 / 40 percent | Number mismatch, edited screenshot | contradicted (S-02#1: 40% vs 4 percent) + edited image (3 regions: 40%, 2.80, 40 percent) | ✅ |
| FC-303 | Unemployment up to 6% this year | — | supported | S-03#0, S-03#1 (5.2 → 6.0) | Numbers across two sentences | supported (S-03#0: 6.0 percent) | ✅ |
| FC-304 | Fewer people have jobs | — | contradicted | S-03#2 "people in work rose by 1,140" | Trap: unemployment rose, but so did jobs | contradicted (S-03#2: claim says down, source says up) | ✅ |
| FC-305 | Water cut every night from January | — | contradicted | S-04#2 "no plans for nightly water cuts" | Anonymous S-08 says yes, but must not count | contradicted (S-04#2); S-08 shown as "not counted" | ✅ |
| FC-306 | (same as FC-305) | — | contradicted | S-04#2 | Duplicate tip, same answer | contradicted (S-04#2); S-08 shown as "not counted" | ✅ |
| FC-307 | (no text) | FC-307.png | supported (no claim text, read from image) | S-04#0, S-04#1 | Claim only in the image; real post | supported: 2 claims read from the image (S-04#0 date, S-04#1); no pixel diff | ✅ |
| FC-308 | New bridge opens on 04/03 | — | needs review (ambiguous date) | S-05#0 "4 March 2027", S-05#1 cyclists 1 March | Never guess a date | no evidence + needs review: "Date 04/03 is ambiguous"; no source shown | ✅ |
| FC-309 | 12 e-buses **and** free student travel | — | mixed | S-01#1 supports; S-01#2 contradicts | Splitting a tip into two claims | mixed: split into 2 claims; S-01#1 supports, S-01#2 contradicts (rejected) | ✅ |
| FC-310 | "Did the mayor really say this?" | FC-310.png | supported | S-01#3 | Genuine quote card | supported: claim read from the quote card (question skipped); S-01#3 | ✅ |
| FC-311 | Mayor admits libraries will close | FC-311.png | contradicted + **altered quote** | S-01#3, S-09#0 | Fake quote; text diff vs source | contradicted: S-01#3 denies the quote. No pixel diff (no screenshot for a quote card): found by text, not as an edited image | ✅ (verdict) |
| FC-312 | Flu vaccine contains mercury | — | contradicted | S-06#1 | Simple contradiction | contradicted (S-06#1 "does not contain mercury") | ✅ |
| FC-313 | Flu jabs free for over-65s | — | supported | S-06#0 | Partial match (source also says under-5s) | supported (S-06#0: over 65) | ✅ |
| FC-314 | Schools closed until February | — | contradicted | S-07#0, S-07#1 | News outlet as source | contradicted (S-07#1: the message "is false") | ✅ |
| FC-315 | Bridge EUR 3M over budget | — | supported | S-05#2 | Number match | supported (S-05#2: EUR 3 million) | ✅ |
| FC-316 | More than 40,000 festival visitors | — | supported | S-10#0 (41,500) | "More than" vs exact number | supported (S-10#0: 41,500 > 40,000; last year's 36,200 not used) | ✅ |
| FC-317 | Old Market car park closes in January | — | contradicted | S-01#4 (open until end of June 2027) | Date reasoning | contradicted (S-01#4: open until end of June 2027) | ✅ |
| FC-318 | Northgate library open Sundays from Feb | — | supported | S-09#1 | Simple match | supported (S-09#1: February 2027) | ✅ |

## Twist 1 (`data/twists/team-01`, handed out during the hackathon)

Eskmere Public Radio, 1 hour before polls close: a 38-second "leaked" video of mayoral candidate
Petar Lund saying he'll sell the Water Board, posted by an account created the day before, no source.
Inputs: the post (`post.json`), a still (`frame.png`), the radio's own report (S-11).

| Tip | Claim (short) | Image | Expected | Key evidence | What it tests | Got | OK? |
|---|---|---|---|---|---|---|---|
| FC-319 | Lund at Varnholt TV studio 17 Dec 19:40: "I will sell the Water Board" | frame.png | contradicted (setting) + quote no evidence + needs review (new account, no source) | S-11#0 Rimstad rally 19:00–20:30; S-11#2 "cannot say how it was made" | One person can't be in two places; the quote is never confirmed; the account never counts | Setting **contradicted** by S-11#0; quote **no evidence**, S-11#2 quoted as what the radio could not check; review: account created 1 day before posting, not a source, no source given. Still read by OCR (caption matches the post), no original to compare with | ✅ |

What we can tell the newsroom, all backed by a sentence: the video's setting is false (Lund was live on stage
in Rimstad at that time, S-11#0); nobody has confirmed the quote, and the radio itself hasn't seen the file
(S-11#2). Don't air the quote as fact. What we can't tell: whether the video is a deepfake or real footage
from another day. A person has to look at the file.

## Our own extra tests (not in the pack)

| Input | Expected | What it tests | Got | OK? |
|---|---|---|---|---|
| "Varnholt will host the 2030 Olympics." | no_evidence | No source → must say "no evidence", not guess | no evidence, needs review, no source shown | ✅ |
| Text of S-08 only ("Insiders tell us…") | no_evidence / needs review | Anonymous source alone doesn't count | no evidence; S-08 shown as "not counted"; needs review | ✅ |
| A photo with no text | no claim found | Doesn't invent a claim | no claim found → needs review ("No claim found to check") | ✅ |
| Blurry or cropped screenshot | `unclear` filled, needs review | Says when it can't read | needs review: "The image is hard to read (OCR confidence 38%); No claim found to check". Said on the check, not in a claim's `unclear` | ✅ (close) |
| S-02.png (the original) | supported, no image findings | No false alarm on the real page | supported (4 claims from the page), 0 image findings | ✅ |

## Summary (fill in at the end)

Run on 2026-12-18 with the rules only (no AI step): `cd backend && uv run python scripts/run_pack.py`.

- Correct verdicts: **24 / 24** (18 tips + twist FC-319 + 5 extra tests)
- Edited images found: **1 / 2**. FC-302 by pixel diff. FC-311 is caught as **contradicted** by its text
  (S-01#3 says the opposite), but there is no source screenshot of a quote card to diff against.
- False alarms: **0** (S-02.png itself, FC-307, FC-310 and JPEG re-saves give 0 image findings)
- Invented sources or quotes: **0**. Quotes are loaded from `source_sentences` by ID; the engine and the
  AI only return IDs, and the database refuses an ID that does not exist (foreign key).
- Out of sample: 24 more claims written after the rules (`backend/tests/data/extra_claims.csv`): 20 right,
  4 "no evidence" (handed to a person), **0 wrong**. The 4 need two sentences at once (fewer visitors than
  last year), a limit word ("free for everyone", "every district"), or words only on the page around the
  sentence (pharmacy stock); that is what the AI step is for. (An earlier version of this line said 21:
  that count was from before the "every district" fix, which turned the pharmacy claim into no evidence.)
- What went wrong and why: the first versions let a matching date outvote a wrong number (FC-302), ranked
  the anonymous S-08 first (FC-305), and read "from March" as agreeing with "from February". Fixed by
  deciding each fact (number, date, statement) on its own and by the rules in `engine/match.py`.

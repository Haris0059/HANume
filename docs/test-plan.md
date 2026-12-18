# Test plan and results

Hand-in: **short results from our own testing**.
Run every tip in `data/sample-pack/claims.csv` through the app and fill in the **Got** and **OK?** columns.

"Expected" is our own reading of `sources.json`. Check it as a team before using it as the answer key.
Pack date: **18 December 2026**.

## Sample pack tips

| Tip | Claim (short) | Image | Expected | Key evidence | What it tests | Got | OK? |
|---|---|---|---|---|---|---|---|
| FC-301 | Bus ticket EUR 2.08 from January | — | supported | S-02#0 | Simple match | | |
| FC-302 | Bus fares up 40% | FC-302.png | contradicted + **edited image** | S-02#1 "rise of 4 percent"; pixel diff vs S-02.png at 40% / 2.80 / 40 percent | Number mismatch, edited screenshot | | |
| FC-303 | Unemployment up to 6% this year | — | supported | S-03#0, S-03#1 (5.2 → 6.0) | Numbers across two sentences | | |
| FC-304 | Fewer people have jobs | — | contradicted | S-03#2 "people in work rose by 1,140" | Trap: unemployment rose, but so did jobs | | |
| FC-305 | Water cut every night from January | — | contradicted | S-04#2 "no plans for nightly water cuts" | Anonymous S-08 says yes, but must not count | | |
| FC-306 | (same as FC-305) | — | contradicted | S-04#2 | Duplicate tip, same answer | | |
| FC-307 | (no text) | FC-307.png | supported (no claim text, read from image) | S-04#0, S-04#1 | Claim only in the image; real post | | |
| FC-308 | New bridge opens on 04/03 | — | needs review (ambiguous date) | S-05#0 "4 March 2027", S-05#1 cyclists 1 March | Never guess a date | | |
| FC-309 | 12 e-buses **and** free student travel | — | mixed | S-01#1 supports; S-01#2 contradicts | Splitting a tip into two claims | | |
| FC-310 | "Did the mayor really say this?" | FC-310.png | supported | S-01#3 | Genuine quote card | | |
| FC-311 | Mayor admits libraries will close | FC-311.png | contradicted + **altered quote** | S-01#3, S-09#0 | Fake quote; text diff vs source | | |
| FC-312 | Flu vaccine contains mercury | — | contradicted | S-06#1 | Simple contradiction | | |
| FC-313 | Flu jabs free for over-65s | — | supported | S-06#0 | Partial match (source also says under-5s) | | |
| FC-314 | Schools closed until February | — | contradicted | S-07#0, S-07#1 | News outlet as source | | |
| FC-315 | Bridge EUR 3M over budget | — | supported | S-05#2 | Number match | | |
| FC-316 | More than 40,000 festival visitors | — | supported | S-10#0 (41,500) | "More than" vs exact number | | |
| FC-317 | Old Market car park closes in January | — | contradicted | S-01#4 (open until end of June 2027) | Date reasoning | | |
| FC-318 | Northgate library open Sundays from Feb | — | supported | S-09#1 | Simple match | | |

## Our own extra tests (not in the pack)

| Input | Expected | What it tests | Got | OK? |
|---|---|---|---|---|
| "Varnholt will host the 2030 Olympics." | no_evidence | No source → must say "no evidence", not guess | | |
| Text of S-08 only ("Insiders tell us…") | no_evidence / needs review | Anonymous source alone doesn't count | | |
| A photo with no text | no claim found | Doesn't invent a claim | | |
| Blurry or cropped screenshot | `unclear` filled, needs review | Says when it can't read | | |
| S-02.png (the original) | supported, no image findings | No false alarm on the real page | | |

## Summary (fill in at the end)

- Correct verdicts: __ / 23
- Edited images found: __ / 2 (FC-302, FC-311)
- False alarms: __
- Invented sources or quotes: __ (must be 0)
- What went wrong and why:

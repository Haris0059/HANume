# 4-minute pitch: script (draft)

Slides: [`deck/`](deck/) (open `deck/index.html`, press N for these notes per slide, T for the timer).

Speaker: Nadza. Demo driver: Haris or Anel. Times are cumulative.

| Time | Section | What to say / show |
|---|---|---|
| 0:00–0:30 | **Hook** | "This bus-fare announcement is going around. Real logo, real layout. One number changed. Last month a local newsroom shared an edited screenshot like this, and the correction got more readers than the story." *(Varnholt Courier, sample pack)* |
| 0:30–1:00 | **Problem** | Tips arrive by WhatsApp, Facebook, X and email, dozens a day. Editors, teachers and moderators must decide quickly: share, publish, delete? Chatbots answer fast, but they can invent a source. |
| 1:00–1:15 | **Pitch line** | "FactCheck: before you share it, see the sentence it came from, or learn that there isn't one." |
| 1:15–2:30 | **Live demo** | 1. Right-click the FC-302 screenshot ("Bus fares up 40%") → side panel. 2. Show: **contradicted**, quote *"This is a rise of 4 percent."* from Varnholt Transit Authority. 3. Show the red boxes: the screenshot differs from the published page at "40%" and "2.80". 4. Type "Varnholt will host the 2030 Olympics" → **no evidence**, sent to review. |
| 2:30–3:00 | **Why trust it** | "Our AI is not allowed to write quotes. It points to a sentence ID; the quote comes from our database. The verdict is computed by code. Anything unclear goes to a person. Every AI call is logged, so we can explain every result." |
| 3:00–3:30 | **Business** | Free add-on for everyone, Pro €4.99/month when you need more. Newsrooms €249/month up to 10 people, then €29 per seat. Schools and universities €499/year. First step: 3 newsroom pilots. |
| 3:30–3:50 | **Testing** | "24 out of 24 correct, 0 invented sources, 0 false alarms. On 24 new claims: 20 right, 4 no evidence, 0 wrong." *(from test-plan.md, run 18 Dec 2026)* |
| 3:50–4:00 | **Close** | "FactCheck doesn't guess. It shows the sentence, or says there isn't one. Team HANume: Haris, Anel, Nadža. Thank you." |

## Backup if the demo fails
Pre-recorded screen capture of the same flow, plus screenshots in the slides.

## Likely judge questions
- **What if the source isn't in your library?** → "No evidence" plus human review. We never guess; partners add sources.
- **How do you stop hallucinations?** → IDs only, quotes from the DB, code computes the verdict, unknown IDs dropped.
- **How do you detect edited images?** → Pixel comparison with the published original, plus a word-level diff against the source text. We report findings, not "FAKE".
- **Why would a newsroom pay?** → One avoided correction is worth more than a year of the plan; the audit log protects their credibility.
- **Cost per check?** → Measured from the `ai_calls` table: €__ *(fill in)*.

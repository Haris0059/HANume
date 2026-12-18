# 4-minute pitch: script (draft)

Slides: [`deck/`](deck/) (open `deck/index.html`, press N for these notes per slide, T for the timer).

Speaker: Nadza. Demo driver: Haris or Anel. Times are cumulative.

| Time | Slide | What to say / show |
|---|---|---|
| 0:00–0:10 | 1 · **Title** | "This is FactCheck. Before you share it, see the sentence it came from, or learn that there isn't one." |
| 0:10–0:35 | 2 · **Problem** | "Faking a screenshot takes a minute. This one has a real logo and a real layout; only the number changed: 4 percent became 40. Checking it by hand takes hours. Share one fake, and people stop trusting you." *(Sample pack: a newsroom shared an edited screenshot last month; the correction got more readers than the story.)* |
| 0:35–0:55 | 3 · **Who faces it** | Journalists, teachers, moderators, everyone. Today: a fact-checking desk (accurate, slow, expensive) or an AI chatbot (fast, can invent a source). |
| 0:55–1:50 | 4 · **How it works + demo** | Video (or live demo): FC-302 screenshot → **contradicted**, quote *"This is a rise of 4 percent."* from Varnholt Transit Authority; then "Varnholt will host the 2030 Olympics" → **no evidence**, sent to a person. |
| 1:50–2:15 | 5 · **Edited screenshot** | Three places differ from the published page: headline, price, percentage. We show the difference; a person decides. |
| 2:15–2:40 | 6 · **Why trust it** | Quotes come from the source, never from the AI. Fixed rules decide the verdict. Not sure? A person checks it. Every AI step is saved. |
| 2:40–3:00 | 7 · **Testing** | "24 out of 24 correct, 0 invented sources, 0 false alarms. On 24 new claims: 20 right, 4 no evidence, 0 wrong." *(from test-plan.md, run 18 Dec 2026)* |
| 3:00–3:25 | 8 · **Business model** | B2C: Free (10 checks a day), Pro €4.99/month, freemium like Spotify. B2B: Newsroom €249/month up to 10 people, Enterprise €29 per seat, Education €499/year. |
| 3:25–3:40 | 9 · **Go to market** | 3 newsroom pilots (one month free), free add-on, Free → Pro, schools via teachers. |
| 3:40–3:50 | 10 · **Team** | "Haris built the backend, Anel the frontend, and I did the business model and this pitch." |
| 3:50–4:00 | 11 · **Close** | "FactCheck doesn't guess. It shows the sentence, or says there isn't one. Thank you." |

## Backup if the demo fails
Pre-recorded screen capture of the same flow, plus screenshots in the slides.

## Likely judge questions
- **What if the source isn't in your library?** → "No evidence" plus human review. We never guess; partners add sources.
- **How do you stop hallucinations?** → IDs only, quotes from the DB, code computes the verdict, unknown IDs dropped.
- **How do you detect edited images?** → Pixel comparison with the published original, plus a word-level diff against the source text. We report findings, not "FAKE".
- **Why would a newsroom pay?** → One avoided correction is worth more than a year of the plan; the audit log protects their credibility.
- **Cost per check?** → Measured from the `ai_calls` table: €__ *(fill in)*.

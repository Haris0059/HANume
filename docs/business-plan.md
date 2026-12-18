# FactCheck: business plan (one page)

**Pitch line:** *Before you share it, see the sentence it came from, or learn that there isn't one.*

## Problem
Claims, quotes and screenshots spread on chat apps and social media faster than anyone can check them.
Edited screenshots are the hardest part: the logo is real, the layout is real, and only the number is wrong.
When a newsroom shares one by mistake, the correction can travel further than the story did
(the Varnholt Courier case in our sample pack). Teachers and moderators face the same problem with less time and no research desk.

## Product
Paste a claim, upload a screenshot or right-click it in the browser. FactCheck:
1. reads the claim (including text inside the image),
2. finds the **exact sentence** in a trusted source that supports or contradicts it,
3. marks the parts of a screenshot that differ from the published original,
4. says **"no evidence"** and sends the case to a person when it can't back up a verdict.

**Why people can trust it:** the AI only points to sentence IDs, and the quote is loaded from our database,
so it **can't invent a source or change a quote**. The verdict comes from plain code, and every AI call is logged.
A newsroom can explain every result it publishes.

## Customers (who pays)
| Segment | Pain | Buyer | Why they pay |
|---|---|---|---|
| **Newsrooms** (main market) | Dozens of tips a day; a shared fake costs credibility | Editor-in-chief / digital editor | Fewer corrections, faster tip handling, an audit trail for every verdict |
| **Schools** | Pupils bring viral claims to class; teachers have no tool to check them | School head / district IT | A media-literacy tool for class: shows *how* to check, not only the answer |
| **Platforms & community moderators** | They have to decide on a post quickly and be able to defend the decision | Trust & safety lead | An API with cited evidence and a human-review flag |
| Everyday users | "Is this real?" before sharing | — (free) | Free browser add-on: brings in users and gets the brand known |

## Pricing
| Plan | Price | Includes |
|---|---|---|
| **Free** | €0 | Browser add-on, 10 checks/day, verdict + source sentence |
| **Classroom** | €39 / teacher / year, or **€390 / school / year** (all teachers) | Unlimited checks, class history, review queue, "how we checked it" view for lessons |
| **Newsroom** | **€249 / month**, 5 seats, 3,000 checks; +€29 per extra seat | Shared review queue, edited-image findings, audit log export, priority support |
| **Platform API** | **€0.04 per check**, volume discounts above 100k/month | JSON verdict + cited sentences + `needs_review` flag |

How we charge: newsrooms and platforms pay monthly (card or invoice); schools pay once a year, timed to their budget cycle.
These prices are **our starting assumptions**, set below the cost of one hour of an editor's time per month. We will test them with pilot customers.
Cost per check (AI + hosting) will be measured from the `ai_calls` table during testing: **€__ per check (to fill in)**.

## Go-to-market
1. **Free add-on** to get users and show that the product works.
2. **3 paid newsroom pilots** (1 month free, then the Newsroom plan): local newsrooms that already run a tip line.
3. **Schools through teachers:** a free teacher trial, then sell the school plan to the head.
4. **API** for moderation teams once the source library is bigger than the pilot set.

## Competition and edge
Manual fact-checking desks are accurate but slow and expensive. General AI chatbots are fast but can invent sources.
**FactCheck is fast and can't invent a source:** every verdict comes with a quote you can click through to, and "no evidence" counts as a real answer.

## Risks
| Risk | What we do about it |
|---|---|
| The source library is too small, so many checks end in "no evidence" | "No evidence" still helps (don't share yet); partners add sources (newsroom archives, public bodies) |
| A wrong verdict damages trust | Code-enforced rules, human review for anything unclear, every result explainable |
| AI costs grow with usage | Price per check on the API; a cache for repeated claims (the same tip often arrives many times) |

**Team HANume:** Haris, Nadza, Anel. Burch SaaS Hackathon, December 2026.

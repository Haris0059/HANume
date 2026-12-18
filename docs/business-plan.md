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
| **Schools and universities** | Pupils and students bring viral claims to class; teachers have no tool to check them | School head / faculty dean / IT | A media-literacy tool for class: shows *how* to check, not only the answer |
| **Community moderators** | They have to decide on a post quickly and be able to defend the decision | Themselves (Pro) | Cited evidence and a human-review flag |
| Everyday users | "Is this real?" before sharing | Themselves (Free → Pro) | Free add-on; Pro when the daily limit isn't enough |

## Pricing: freemium for individuals (B2C), subscriptions for organisations (B2B)
| Plan | Who | Price | Includes |
|---|---|---|---|
| **Free** | Everyday users | €0 | Browser add-on, 10 checks/day (3 of them image checks), verdict + source sentence |
| **Pro** | Freelance journalists, teachers, moderators | **€4.99 / month** | Up to 300 checks/month, edited-image findings, check history |
| **Newsroom** | Newsrooms up to 10 people | **€249 / month**, up to 10 seats | Shared review queue, edited-image findings, audit log export |
| **Enterprise** | Newsrooms and media groups with 11+ people | **€29 / seat / month**, yearly contract | Everything in Newsroom + single sign-on, own source library, priority support |
| **Education** | Schools and universities | **€499 / year** per school or per university faculty, all teachers and staff; free teacher trial first | Class history, review queue, "how we checked it" view for lessons |

How we charge: Pro and Newsroom monthly by card; Enterprise and Education yearly by invoice (schools and universities buy per academic year).
Free works like the Spotify model: anyone can use it, and the daily limit makes Pro worth paying for.
These prices are **our starting assumptions**. We will test them with pilot customers.
Cost per check (AI + hosting) will be measured from the `ai_calls` table during testing: **€__ per check (to fill in)**.

## Go-to-market
1. **Free add-on** to get users and show that the product works.
2. **3 paid newsroom pilots** (1 month free, then the Newsroom plan): local newsrooms that already run a tip line.
3. **Schools through teachers:** a free teacher trial, then sell the Education plan to the school head or faculty.
4. **Free → Pro:** the daily limit and image checks bring heavy users to Pro.

## Competition and edge
Manual fact-checking desks are accurate but slow and expensive. General AI chatbots are fast but can invent sources.
**FactCheck is fast and can't invent a source:** every verdict comes with a quote you can click through to, and "no evidence" counts as a real answer.

## Risks
| Risk | What we do about it |
|---|---|
| The source library is too small, so many checks end in "no evidence" | "No evidence" still helps (don't share yet); partners add sources (newsroom archives, public bodies) |
| A wrong verdict damages trust | Code-enforced rules, human review for anything unclear, every result explainable |
| Free users cost AI money | Daily limit on Free; a cache for repeated claims (the same viral claim is checked many times) |

**Team HANume:** Haris, Anel, Nadža. Burch SaaS Hackathon, December 2026.

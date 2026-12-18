# Pricing and revenue model: options

Working notes for the business plan. Nothing here is final. Pick one model, then move the result into `business-plan.md`
and record the decision in `team-log.md`.

## Who pays (recap)
| Customer | Pays? | How they buy |
|---|---|---|
| **Newsrooms** | Yes, main revenue | Team subscription, monthly; editor decides quickly |
| **Schools** | Yes | Yearly licence; slow budget cycle, wants a fixed price |
| **Platforms / moderation teams** | Yes | API, pay per use; volume can be high |
| **Everyday users** | No (or very little) | Free add-on; they bring reach, not revenue |

Key fact for pricing: **every check costs us money** (an AI call). So "unlimited free" is dangerous, and usage must be visible in each plan.

## Current pricing (2026-12-18, D43 → D44 → D45)
| Plan | Type | Model | Price (assumption) |
|---|---|---|---|
| **Free** | B2C | Freemium (A) | €0, 10 checks/day (3 image checks) |
| **Pro** | B2C | Freemium upgrade (A) | €4.99/month, up to 300 checks/month, image findings, history |
| **Newsroom** | B2B | Subscription (B + D) | €249/month, up to 10 seats |
| **Enterprise** | B2B | Per seat (B) | €29/seat/month for 11+ seats, yearly contract |
| **Education** | B2B | Site licence (E) | €499/year per school or university faculty; free teacher trial |

**Why these numbers**
- Newsroom at 10 seats = €24.90 per seat. Enterprise at €29/seat is a bit more per seat because it adds single sign-on, an own source library and priority support. An 11-person team pays €319/month, so there is no price drop when a newsroom grows.
- Education is **yearly only**: schools and universities buy per academic year, by invoice, with one approval. A €150/month option would cost €1,800 a year, over 3× the yearly price, so it makes no sense next to €499/year.
- Universities pay **per faculty**, so a big university pays more than a small school without a separate price list.

## The options

| # | Model | How it works | Good | Bad | Fits |
|---|---|---|---|---|---|
| A | **Freemium** | Free plan with limits; pay to unlock more | Easy to try; the browser add-on spreads by itself; shows that the product works | Free users cost AI money; few individuals ever pay | Everyday users, teachers trying it |
| B | **Per-seat subscription** | €X per user per month | Simple, predictable income; standard for B2B SaaS | Heavy users cost more than light ones at the same price | Newsrooms |
| C | **Usage-based (per check)** | €X per check, volume discounts | Price follows our cost, so we never lose money on a check | Unpredictable bill; customers hesitate to use it | Platforms / API |
| D | **Tiered plans** (seats + check quota) | Starter / Team / Pro, each with N seats and N checks | Clear upgrade path; quota protects our costs | Slightly more complex to explain | Newsrooms |
| E | **Site licence** | One yearly price per school or district | Matches how schools buy; one approval, every teacher gets access | Lower price per user; slow sales | Schools |
| F | **Grants / sponsorship** | A foundation or company pays so schools use it for free | Schools get it free, we still earn | Depends on finding a sponsor; not reliable at the start | Schools (later) |

## Is freemium a good idea?
**Yes, as a way to get users, not as the way we make money.**
- ✅ The browser add-on is the natural free product: people install it, see it work and tell others. Teachers and journalists often try tools on their own before their organisation pays.
- ✅ "Never invents a source" is easier to believe after you've tried it than after you've been told.
- ⚠️ Each free check costs us an AI call, so free must be **capped** (e.g. 10 checks/day) and we should **cache** repeated claims (the same viral claim gets checked many times).
- ⚠️ Our money comes from **organisations**, not from individuals. Freemium only works if free users lead us to their newsroom or school.

## First recommendation (outdated, see "Current pricing" above)
One model per customer type, all under the same product:

| Plan | Model | Starting idea (assumption) |
|---|---|---|
| **Free** | Freemium (A) | Add-on, ~10 checks/day, verdict + source sentence |
| **Newsroom** | Tiered subscription (B + D) | ~€249/month, 5 seats, 3,000 checks; extra seats/checks paid |
| **School** | Site licence (E) | ~€390/school/year, all teachers; teacher trial first |
| **Platform API** | Usage-based (C) | ~€0.04/check, cheaper at volume |

**Why:** each customer pays the way they already buy things. Newsrooms bring steady monthly income, schools bring yearly income at a fixed price, platforms bring volume, and the free add-on brings users.
**Pitch sentence:** *"Free for anyone who wants to check a claim; paid for teams that have to stand behind the answer."*

## Open questions for the team
- [ ] Cost per check (from `ai_calls`), so we can be sure every paid plan earns more than it costs
- [ ] Free limit: 10 checks/day, or 30 checks/month?
- [ ] Do we offer the Newsroom plan as a 1-month free pilot?
- [ ] Do we show the API in the pitch, or only mention it as "later"?
- [ ] Are the € numbers right for our region? (They are guesses; we test them with pilot customers.)

> All prices are team assumptions, not market data. Don't present them as researched figures in the pitch.

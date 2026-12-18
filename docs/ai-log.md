# AI use log

Hand-in. Card rule: *"AI tools like ChatGPT and Copilot are allowed for building. Log every use.
Your team must understand and check its own work."*

Claude Code adds rows automatically through the `ai-log` skill (`.claude/skills/ai-log/SKILL.md`).
**Used ChatGPT, Copilot or anything else outside Claude Code?** Add a row yourself, or tell Claude
"log that I used ChatGPT for X".

Never delete or rewrite rows. To correct one, add a new row.

| When | Who | Tool | Area | What the AI did | Files | How it was checked | Human decision |
|---|---|---|---|---|---|---|---|
| 2026-12-18 | Haris0059 | Claude Code (Opus 5.5) | infra | Set up the repo: folders, Docker Postgres + Adminer, README, `.gitignore`, `.editorconfig` | `docker-compose.yml`, `README.md`, `.env.example`, `frontend/`, `backend/`, `docs/`, `db/init/` | Started Postgres + Adminer, ran `select version()`, Adminer returned HTTP 200 | accepted |
| 2026-12-18 | Haris0059 | Claude Code (Opus 5.5) | infra | Copied the team's `commit-message` skill into the repo | `.claude/skills/commit-message/SKILL.md` | Read by Haris | accepted |
| 2026-12-18 | Haris0059 | Claude Code (Opus 5.5) | research | Reviewed Card 1, suggested the stack, the image checks and image reading | — | Checked against the card; later changed after reading the sample pack (see team log D9, D13) | changed: web search and ELA dropped |
| 2026-12-18 | Haris0059 | Claude Code (Opus 5.5) | data | Committed the sample pack zip + unzip instructions | `data/sample-pack.zip`, `README.md`, `.gitignore` | Zip contents listed and text files read before committing | accepted |
| 2026-12-18 | Haris0059 | Claude Code (Opus 5.5) | docs | Read the sample pack + images; wrote architecture, team log and test plan with expected verdicts | `docs/architecture.md`, `docs/team-log.md`, `docs/test-plan.md` | Claude compared each expected verdict with `sources.json`; **team has not checked the expected verdicts yet** | pending review |
| 2026-12-18 09:20 | Haris0059 | Claude Code (Opus 5.5) | infra | Created the `ai-log` skill, this file and `CLAUDE.md` so every AI use gets logged | `.claude/skills/ai-log/SKILL.md`, `docs/ai-log.md`, `CLAUDE.md`, `docs/team-log.md`, `docs/README.md` | Read by Haris | pending review |
| 2026-12-18 09:28 | itnadza | Claude Code (Opus 5.5) | docs | Drafted the one-page business plan (customers, pricing, go-to-market) and the 4-minute pitch script | `docs/business-plan.md`, `docs/pitch/script.md`, `docs/README.md`, `docs/team-log.md` | Read against Card 1 and the sample pack; prices are team assumptions, not market data; test numbers left blank until real results exist | pending review |
| 2026-12-18 09:45 | itnadza | Claude Code (Opus 5.5) | docs | Wrote Nadza's checklist for the business plan and the 4-minute pitch | `docs/pitch/nadza-checklist.md` | Read against Card 1 hand-in list and the existing docs | pending review |
| 2026-12-18 09:59 | itnadza | Claude Code (Opus 5.5) | docs | Wrote pricing options (freemium, seats, usage, tiers, site licence, grants) and recommended a hybrid model | `docs/pricing.md` | Read against the customer list in Card 1 and the sample pack; prices marked as assumptions | pending review |
| 2026-12-18 11:07 | itnadza | Claude Code (Opus 5.5) | docs | Recorded the team's pricing choice (Newsroom subscription + School licence) as D20 and in pricing.md | `docs/team-log.md`, `docs/pricing.md` | Matches what Nadza reported from the team | accepted |
| 2026-12-18 11:16 | itnadza | Claude Code (Opus 5.5) | docs | Added B2C freemium (Free + Pro) to pricing, updated business plan, pitch script and team log (D21) | `docs/business-plan.md`, `docs/pricing.md`, `docs/pitch/script.md`, `docs/team-log.md` | Prices are assumptions; Pro price and limits not yet agreed by the team | pending review |
| 2026-12-18 11:29 | itnadza | Claude Code (Opus 5.5) | docs | Changed B2B pricing: Newsroom up to 10 seats, Enterprise per seat, Education yearly for schools + universities (D22); suggested €29/seat and per-faculty pricing | `docs/business-plan.md`, `docs/pricing.md`, `docs/pitch/script.md`, `docs/team-log.md` | Price maths checked (10 × €24.90, 11 × €29 = €319, 12 × €150 = €1,800); prices are assumptions | pending review |
| 2026-12-18 11:47 | itnadza | Claude Code (Opus 5.5) | docs | Reordered team names to Haris, Anel, Nadža (H-A-N in HANume) | `README.md`, `docs/business-plan.md`, `docs/pitch/script.md` | grep for the old order returns nothing | accepted |

---
name: ai-log
description: Log every use of AI in this project to docs/ai-log.md (hackathon rule: "Log every use"). Use at the end of EVERY task where Claude wrote, changed, reviewed or explained code, docs, data or decisions; before every commit; and whenever someone says "log this", "log that I used ChatGPT/Copilot/Gemini for X", or asks to record AI use.
---

# AI use log

The hackathon card says: *"AI tools like ChatGPT and Copilot are allowed for building. Log every use.
Your team must understand and check its own work. Treating an invented result as true costs points."*

The log lives in `docs/ai-log.md`. It is a hand-in, so judges will read it.

## When to add an entry

- **After every task** you (Claude) did in this repo: code, docs, config, data, research, reviews, explanations
  that led to a decision. One entry per task, not one per tool call.
- **Before every commit** that contains AI-made or AI-changed work, if that work is not logged yet.
  Stage `docs/ai-log.md` in the same commit.
- **When a teammate reports outside AI use** ("I used ChatGPT to write the pricing section"). Log it with
  their name and the tool they named.
- Skip only pure chit-chat that produced nothing and decided nothing.

## How

1. Get the facts. Do not guess them:
   - time: `date '+%Y-%m-%d %H:%M'`
   - who: `git config user.name` (the person driving the session), or the name the teammate gave
   - tool and model: for yourself, your own model name (e.g. "Claude Code (Opus 5.5)"); for others, what they said
2. Append **one row** to the table in `docs/ai-log.md`. Never rewrite or delete older rows. To correct a row,
   add a new row that says what it corrects.
3. Fill every column truthfully:

| Column | What to write |
|---|---|
| When | `YYYY-MM-DD HH:MM` from `date` |
| Who | git user name / teammate name |
| Tool | e.g. `Claude Code (Opus 5.5)`, `ChatGPT`, `Copilot` |
| Area | `backend`, `frontend`, `extension`, `docs`, `data`, `infra`, `research` |
| What the AI did | One short sentence, concrete: "Wrote ELA-free pixel diff in `backend/app/pipeline/image_diff.py`" |
| Files | Paths touched, or `—` |
| How it was checked | What was **actually** done to verify: tests run, app started, compared with `sources.json`, read by a person. If nothing was checked, write **`not checked yet`**. Never claim a check that did not happen |
| Human decision | `accepted`, `changed: <how>`, `rejected: <why>`, or `pending review` |

4. If the work also produced a **decision** (stack, rule, scope), add it to `docs/team-log.md` under Decisions
   as well. That log is for decisions; this one is for AI use.

## Rules

- Be honest and specific. This log protects the team: it shows that every AI result was understood and checked.
- If an AI output turned out to be wrong (invented a value, wrong verdict, broken code), log that too, with what
  was fixed. That is a point in our favour, not against us.
- Do not paste secrets, API keys or long prompts into the log. Summarise.
- The product's own runtime AI calls (Claude inside the FactCheck pipeline) are logged by the app in the
  `ai_calls` table, not here. This file is about the team using AI to **build**.

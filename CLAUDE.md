# HANume: FactCheck (Burch SaaS Hackathon, Card 1)

Read `docs/architecture.md` before changing code. Sample data: `data/sample-pack/` (unzip `data/sample-pack.zip`).

## Always
- **Log every AI use.** At the end of every task that wrote, changed, reviewed or explained anything, use the
  `ai-log` skill to append a row to `docs/ai-log.md`. Do this before committing and include the file in the commit.
  This is a hackathon rule; missing entries cost points.
- Record new decisions (stack, rules, scope) with their reasons in `docs/team-log.md`.
- Commit messages: follow the `commit-message` skill.
- Never commit `.env` or API keys.

## Product rules (from the card; never break them)
- Every verdict rests on a sentence from `sources.json`. Never invent a source, quote, number or date.
- Say "no evidence" or "unclear" and hand the case to a person instead of guessing.
- Anonymous websites never decide a verdict on their own.

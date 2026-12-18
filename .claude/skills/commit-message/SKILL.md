---
name: commit-message
description: Write the git commit message whenever committing, or when the user says "commit", "stage and commit", "push changes", or asks to save or finalize changes. Use before every `git commit`.
model: haiku
---

# Commit messages

Before committing, run `git diff --staged` (and `git log -5 --format=%s` to match the repo's style) and write the message from what is actually staged.

## Format

- One line only: no body, no trailer, no trailing period.
- Imperative, sentence case, no prefix (`Add`, `Fix`, `Remove`, `Rename`). No `feat:`/`fix:` tags.
- Aim for under 50 characters, hard cap 72.
- Say what changed in concrete terms. Name the thing: `Add JWT authentication middleware`, not `Update auth`.

## Rules

- No attribution: no "Generated with Claude Code", no `Co-Authored-By` lines.
- No vague messages ("Update files", "Fix issues", "Misc changes").
- If the staged diff mixes unrelated changes, say so and suggest splitting it into separate commits instead of writing an "and" message.
- If the repo's CLAUDE.md sets a different commit convention, follow that; it overrides this file.
- Commit only when the user asked for a commit. Never push unless asked.

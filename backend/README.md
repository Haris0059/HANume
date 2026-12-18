# Backend

**Owner:** Haris. Plan: `docs/backend-plan.md`

Stack: Python + FastAPI + Claude API. See `docs/architecture.md` (pipeline, data model, API).

The database runs in Docker from the repo root (`docker compose up -d`).
Connect with `DATABASE_URL` from `.env`:

```
postgresql://hanume:hanume@localhost:5432/hanume
```

Once chosen, document here:
- How to install & run
- Which URL/port the API runs on
- Migration / seed commands

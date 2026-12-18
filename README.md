# HANume

Hackathon project — Haris, Nadza, Anel.

## Structure

```
frontend/        UI (stack TBD)
backend/         API / server (stack TBD)
docs/            architecture, decisions, pitch material
db/init/         SQL run on first DB start (schema / seed)
docker-compose.yml   local PostgreSQL + Adminer
```

## Team

| Area     | Owner |
|----------|-------|
| Frontend | TBD   |
| Backend  | TBD   |
| Docs     | TBD   |

## Getting started

Requirements: Git, Docker (with Docker Compose).

```bash
git clone git@github.com:Haris0059/HANume.git
cd HANume
cp .env.example .env
docker compose up -d
```

- PostgreSQL: `localhost:5432` — user / password / db: `hanume` (see `.env`)
- Adminer (DB web UI): http://localhost:8081 — System **PostgreSQL**, Server **db**

Useful commands:

```bash
docker compose ps          # status
docker compose logs -f db  # DB logs
docker compose down        # stop (data kept)
docker compose down -v     # stop + wipe data
```

## Workflow

- Don't commit straight to `main` — branch per feature: `frontend/login-page`, `backend/auth`, `docs/architecture`
- Open a PR, someone else gives it a quick look, merge
- Pull `main` often to avoid big conflicts
- Never commit `.env`

## Troubleshooting

**`port is already allocated` / `address already in use`** — something else on your
machine uses that port (e.g. a local Postgres). Change `POSTGRES_PORT` (e.g. `5434`)
and/or `ADMINER_PORT` in your `.env`, update the port in `DATABASE_URL`, then
`docker compose up -d` again.

# HANume

Burch SaaS Hackathon, Card 1: **FactCheck**. Checks claims, quotes and screenshots before people share them. Team: Haris, Nadza, Anel.

Start with [`docs/architecture.md`](docs/architecture.md), then [`docs/team-log.md`](docs/team-log.md) and [`docs/test-plan.md`](docs/test-plan.md).

## Structure

```
frontend/        web app: React + Vite + TS + Tailwind
backend/         API: Python + FastAPI + Claude
extension/       Chrome extension (Manifest V3), to be created
docs/            architecture, decisions, pitch material
data/            sample-pack.zip — official hackathon sample data
db/init/         SQL run on first DB start (schema / seed)
docker-compose.yml   local PostgreSQL + Adminer
```

## Team

| Area     | Owner |
|----------|-------|
| Frontend | Anel  |
| Backend  | Haris |
| Docs     | Nadza |

## Getting started

Requirements: Git, Docker (with Docker Compose).

```bash
git clone git@github.com:Haris0059/HANume.git
cd HANume
cp .env.example .env
unzip data/sample-pack.zip -d data/   # before the first start: the DB seed reads it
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

## Sample data

The hackathon sample pack (claims, sources, publishers, images) is in `data/sample-pack.zip`.
Unzip it once after cloning — the unzipped folder is gitignored:

```bash
unzip data/sample-pack.zip -d data/
# -> data/sample-pack/README.md, FIELDS.md, claims.csv, sources.json, publishers.csv, images/, source-images/
```

Start with `data/sample-pack/README.md` and `FIELDS.md`. All people, places and websites in it are made up.

## Workflow

- **One-time after cloning:** `cd backend && uv sync && uv run pre-commit install`. From then on every commit runs Ruff (lint + format) on `backend/` and blocks it if something is wrong. Ruff fixes what it can; then `git add` and commit again.

- Don't commit straight to `main` — branch per feature: `frontend/login-page`, `backend/auth`, `docs/architecture`
- Open a PR, someone else gives it a quick look, merge
- Pull `main` often to avoid big conflicts
- Never commit `.env`

## Troubleshooting

**`port is already allocated` / `address already in use`** — something else on your
machine uses that port (e.g. a local Postgres). Change `POSTGRES_PORT` (e.g. `5434`)
and/or `ADMINER_PORT` in your `.env`, update the port in `DATABASE_URL`, then
`docker compose up -d` again.

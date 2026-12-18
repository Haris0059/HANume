# 001: Local PostgreSQL in Docker

**Date:** 2026-12-18 · **Status:** accepted

## Context
Three people need the same database while developing, without installing and
configuring a DB server on each machine.

## Decision
PostgreSQL 17 via `docker-compose.yml` in the repo root, plus Adminer as a web UI.
Schema/seed scripts live in `db/init/` (until the backend picks a migration tool).

## Why / trade-offs
- Same version and config for everyone; one command to start, one to reset.
- Each person has their own local data — shared data must come from seed scripts or migrations.

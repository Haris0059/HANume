# db/init

`.sql` / `.sh` files here run **once**, in alphabetical order, the first time the
database volume is created. Name them `001_schema.sql`, `002_seed.sql`, ...

Changed a script? Reset your local DB to re-run them:

```bash
docker compose down -v && docker compose up -d
```

(Once the backend picks an ORM / migration tool, migrations may replace this.)

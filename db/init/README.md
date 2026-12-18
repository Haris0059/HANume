# db/init

Run automatically, in order, **once**: the first time the database volume is created.

| File | What |
|---|---|
| `001_schema.sql` | All tables, indexes, constraints and views |
| `002_seed_sample_pack.sql` | Loads `data/sample-pack/` (publishers, sources, sentences, tips). Skips with a NOTICE if the pack isn't unzipped |
| `003_seed_app.sql` | Plans Free / Pro / Newsroom / Enterprise / Education (id `school`) from `docs/business-plan.md` (team assumptions), 3 organisations, 5 demo users (password `demo1234`) |
| `004_seed_twists.sql` | Loads every folder in `data/twists/` (twists handed out during the hackathon): `new-sources.json`, optional `new-publishers.csv`, and `post.json` as a tip with the post details. Skips if there are none |

Changed a file, or unzipped the pack after the first start? Reset:

```bash
docker compose down -v && docker compose up -d
docker compose logs db | grep -E "NOTICE|ERROR"   # expect: Sample pack loaded: 8 publishers, 10 sources, 28 sentences, 18 tips
```

Tests (in `db/tests/`):

```bash
docker exec -i hanume-db psql -U hanume -d hanume < db/tests/constraints.sql   # bad data must be rejected
docker exec -i hanume-db psql -U hanume -d hanume < db/tests/retrieval.sql     # search baseline on the 18 tips
```

## Demo accounts

| Email | Role | Organisation (plan) |
|---|---|---|
| mina@courier.example | reviewer | The Varnholt Courier (newsroom) |
| reporter@courier.example | user | The Varnholt Courier (newsroom) |
| teacher@school.example | reviewer | Varnholt Secondary School (school) |
| reader@example.example | user | Individual users (free) |
| admin@factcheck.example | admin | The Varnholt Courier (newsroom) |

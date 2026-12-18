"""Postgres pool and every SQL query of the app."""

from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from app.config import get_settings
from app.engine.reference import Publisher, Source

pool = ConnectionPool(get_settings().database_url, open=False, kwargs={"row_factory": dict_row})


def _all(sql: str, params: tuple = ()) -> list[dict]:
    with pool.connection() as conn:
        return conn.execute(sql, params).fetchall()


def _one(sql: str, params: tuple = ()) -> dict | None:
    rows = _all(sql, params)
    return rows[0] if rows else None


# Users

USER = """
    SELECT u.id, u.email, u.display_name, u.role, u.password_hash,
           o.id AS org_id, o.name AS org_name, o.plan_id
    FROM users u JOIN organizations o ON o.id = u.org_id
"""


def user_by_email(email: str) -> dict | None:
    return _one(USER + " WHERE lower(u.email) = lower(%s)", (email,))


def user_by_id(user_id: int) -> dict | None:
    return _one(USER + " WHERE u.id = %s", (user_id,))


def create_user(email: str, password_hash: str, display_name: str) -> int:
    """A new sign-up gets its own organisation on the free plan."""
    with pool.connection() as conn, conn.transaction():
        org = conn.execute(
            "INSERT INTO organizations (name, kind) VALUES (%s, 'individual') RETURNING id",
            (display_name,),
        ).fetchone()
        user = conn.execute(
            "INSERT INTO users (org_id, email, password_hash, display_name) "
            "VALUES (%s, %s, %s, %s) RETURNING id",
            (org["id"], email, password_hash, display_name),
        ).fetchone()
    return user["id"]


# Reference data


def sources() -> list[dict]:
    rows = _all("SELECT * FROM sentence_context ORDER BY source_id, position")
    by_source: dict[str, dict] = {}
    for r in rows:
        src = by_source.setdefault(
            r["source_id"],
            {
                "source_id": r["source_id"],
                "title": r["title"],
                "url": r["url"],
                "published_at": r["published_at"],
                "publisher": r["publisher"],
                "publisher_kind": r["publisher_kind"],
                "counts_as_evidence": r["counts_as_evidence"],
                "sentences": [],
            },
        )
        src["sentences"].append({"sentence_id": r["sentence_id"], "text": r["text"]})
    return list(by_source.values())


def reference() -> tuple[list[Publisher], list[Source]]:
    """Publishers and sources as the engine's objects (same as load_pack() in the tests)."""
    publishers = [
        Publisher(**r) for r in _all("SELECT publisher_id, name, kind, website FROM publishers")
    ]
    rows = _all(
        "SELECT source_id, publisher_id, published_at, title, url, image_path, text "
        "FROM sentence_context ORDER BY source_id, position"
    )
    sources: dict[str, dict] = {}
    for r in rows:
        text = r.pop("text")
        sources.setdefault(r["source_id"], {**r, "sentences": []})["sentences"].append(text)
    return publishers, [
        Source(**{**s, "sentences": tuple(s["sentences"])}) for s in sources.values()
    ]


def tips() -> list[dict]:
    return _all("SELECT * FROM tips ORDER BY tip_id")


# Billing


def billing(org_id: int) -> dict | None:
    return _one(
        """SELECT p.plan_id, p.name, p.price_eur_month, p.checks_per_month,
                  u.checks_this_month, p.has_review_queue
           FROM org_usage u JOIN plans p USING (plan_id) WHERE u.org_id = %s""",
        (org_id,),
    )

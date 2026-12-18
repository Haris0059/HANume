"""Postgres pool and every SQL query of the app."""

from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool

from app.config import get_settings
from app.engine.reference import Publisher, Source

# check: a connection the DB dropped (restart, reset) is replaced instead of failing the request.
pool = ConnectionPool(
    get_settings().database_url,
    open=False,
    kwargs={"row_factory": dict_row},
    check=ConnectionPool.check_connection,
)


def _all(sql: str, params: tuple = ()) -> list[dict]:
    with pool.connection() as conn:
        return conn.execute(sql, params).fetchall()


def _one(sql: str, params: tuple = ()) -> dict | None:
    rows = _all(sql, params)
    return rows[0] if rows else None


# Users

USER = """
    SELECT u.id, u.email, u.display_name, u.role, u.password_hash,
           o.id AS org_id, o.name AS org_name, o.plan_id, p.has_review_queue
    FROM users u JOIN organizations o ON o.id = u.org_id JOIN plans p USING (plan_id)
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


# Plans and usage

PLAN = """SELECT plan_id, name, price_eur, billing_period, checks_limit, image_checks_limit,
                 limit_period, reviewer_seats, has_review_queue, for_who, features FROM plans"""


def plans() -> list[dict]:
    return _all(PLAN + " ORDER BY sort_order")


def plan(plan_id: str) -> dict | None:
    return _one(PLAN + " WHERE plan_id = %s", (plan_id,))


def usage(plan_id: str, org_id: int | None, guest_id: str | None) -> dict:
    """
    Checks used in the plan's current period (today for Free, this calendar month otherwise),
    counted per organisation, or per guest ID for guests.
    """
    p = plan(plan_id)
    who, value = ("org_id", org_id) if org_id is not None else ("guest_id", guest_id)
    counts = _one(
        f"""SELECT count(*) AS checks_used,
                   count(*) FILTER (WHERE image_path IS NOT NULL) AS image_checks_used
            FROM checks
            WHERE {who} = %s AND created_at >= date_trunc(%s, now())""",
        (value, p["limit_period"]),
    )
    return {
        "plan": plan_id,
        "period": p["limit_period"],
        "checks_used": counts["checks_used"],
        "checks_limit": p["checks_limit"],
        "image_checks_used": counts["image_checks_used"],
        "image_checks_limit": p["image_checks_limit"],
    }


def set_plan(user: dict, plan_id: str, has_review_queue: bool) -> None:
    """No payment in the hackathon: the organisation just switches plan. A plan with a review
    queue makes the user a reviewer (admins stay admins)."""
    with pool.connection() as conn, conn.transaction():
        conn.execute(
            "UPDATE organizations SET plan_id = %s WHERE id = %s", (plan_id, user["org_id"])
        )
        if user["role"] != "admin":
            role = "reviewer" if has_review_queue else "user"
            conn.execute("UPDATE users SET role = %s WHERE id = %s", (role, user["id"]))


# Checks


def save_check(
    check: dict, claims: list[dict], findings: list[dict], ai_calls: list[dict] = ()
) -> int:
    """One check with its claims, evidence, image findings and AI calls, in one transaction."""
    check = {**check, "post": Jsonb(check["post"]) if check.get("post") else None}
    with pool.connection() as conn, conn.transaction():
        row = conn.execute(
            """INSERT INTO checks (org_id, user_id, guest_id, origin, input_text, image_path,
                                   page_url, post, transcript, ocr_confidence, status, verdict,
                                   needs_review, review_reason, finished_at)
               VALUES (%(org_id)s, %(user_id)s, %(guest_id)s, %(origin)s, %(input_text)s,
                       %(image_path)s, %(page_url)s, %(post)s, %(transcript)s,
                       %(ocr_confidence)s, 'done',
                       %(verdict)s, %(needs_review)s, %(review_reason)s, now())
               RETURNING id""",
            check,
        ).fetchone()
        for n, c in enumerate(claims):
            claim_row = conn.execute(
                """INSERT INTO check_claims
                       (check_id, position, claim_text, verdict, unclear, reasons)
                   VALUES (%s, %s, %s, %s, %s, %s) RETURNING id""",
                (row["id"], n, c["claim"], c["verdict"], c["unclear"], c["reasons"]),
            ).fetchone()
            for e in c["evidence"]:
                # sentence_id is a foreign key: a sentence that doesn't exist can't be saved.
                conn.execute(
                    """INSERT INTO evidence (claim_id, sentence_id, stance, decided_by, counted,
                                             reason, match_score)
                       VALUES (%s, %s, %s, %s, %s, %s, %s)
                       ON CONFLICT (claim_id, sentence_id) DO NOTHING""",
                    (
                        claim_row["id"],
                        e["sentence_id"],
                        e["stance"],
                        e["decided_by"],
                        e["counted"],
                        e["reason"],
                        e["score"],
                    ),
                )
        for f in findings:
            conn.execute(
                """INSERT INTO image_findings (check_id, kind, compared_source_id, detail, regions,
                                               overlay_path)
                   VALUES (%s, %s, %s, %s, %s, %s)""",
                (
                    row["id"],
                    f["kind"],
                    f["source_id"],
                    f["detail"],
                    Jsonb(f["regions"]),
                    f["overlay_path"],
                ),
            )
        for a in ai_calls:
            conn.execute(
                """INSERT INTO ai_calls (check_id, step, model, prompt, response, input_tokens,
                                         output_tokens, error)
                   VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
                (
                    row["id"],
                    a["step"],
                    a["model"],
                    a["prompt"],
                    Jsonb(a["response"]),
                    a["input_tokens"],
                    a["output_tokens"],
                    a["error"],
                ),
            )
    return row["id"]


def checks(where: str, params: tuple) -> list[dict]:
    """Checks with their claims, findings and latest review, newest first."""
    rows = _all(
        f"""SELECT c.*, r.decision, r.note, r.created_at AS reviewed_at, ru.email AS reviewer_email
            FROM checks c
            LEFT JOIN LATERAL (SELECT * FROM reviews WHERE check_id = c.id
                               ORDER BY created_at DESC LIMIT 1) r ON true
            LEFT JOIN users ru ON ru.id = r.reviewer_id
            WHERE {where} ORDER BY c.id DESC""",
        params,
    )
    if not rows:
        return []
    ids = [r["id"] for r in rows]
    claims = _all(
        "SELECT * FROM check_claims WHERE check_id = ANY(%s) ORDER BY check_id, position", (ids,)
    )
    findings = _all("SELECT * FROM image_findings WHERE check_id = ANY(%s) ORDER BY id", (ids,))
    # The quote always comes from source_sentences, by ID: never from what the engine or AI wrote.
    evidence = _all(
        """SELECT e.claim_id, e.sentence_id, e.stance, e.counted, e.reason, e.decided_by,
                  sc.text AS quote, sc.source_id, sc.title, sc.publisher, sc.publisher_kind,
                  sc.url, sc.published_at
           FROM evidence e JOIN sentence_context sc USING (sentence_id)
           WHERE e.claim_id = ANY(%s) ORDER BY e.claim_id, e.counted DESC, e.id""",
        ([c["id"] for c in claims],),
    )
    for c in claims:
        c["evidence"] = [e for e in evidence if e["claim_id"] == c["id"]]
    for r in rows:
        r["claims"] = [c for c in claims if c["check_id"] == r["id"]]
        r["findings"] = [f for f in findings if f["check_id"] == r["id"]]
    return rows


def user_checks(user_id: int) -> list[dict]:
    return checks("c.user_id = %s", (user_id,))


def review_queue(org_id: int) -> list[dict]:
    """Checks of the organisation that need a person and have no review yet."""
    return checks("c.org_id = %s AND c.needs_review AND r.id IS NULL", (org_id,))


def check_by_id(check_id: int) -> dict | None:
    rows = checks("c.id = %s", (check_id,))
    return rows[0] if rows else None


def add_review(check_id: int, reviewer_id: int, decision: str, note: str) -> None:
    _all(
        "INSERT INTO reviews (check_id, reviewer_id, decision, note) VALUES (%s, %s, %s, %s) "
        "RETURNING id",
        (check_id, reviewer_id, decision, note),
    )

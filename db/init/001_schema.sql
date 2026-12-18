-- FactCheck schema. Runs once, when the DB volume is first created.
-- Reset: docker compose down -v && docker compose up -d
--
-- Conventions
--   * Status/verdict columns are TEXT + CHECK, not Postgres ENUMs: values are easy to change mid-hackathon.
--   * Sample-pack IDs (P-1, S-02, FC-301) are kept as the primary keys of the reference tables,
--     so results can be compared with the pack directly.
--   * Our own rows (users, checks, ...) use BIGINT identity keys.

CREATE EXTENSION IF NOT EXISTS pg_trgm;   -- fuzzy text matching for retrieval
CREATE EXTENSION IF NOT EXISTS pgcrypto;  -- bcrypt hashes for demo users in the seed


-- Reference data (sample pack)

CREATE TABLE publishers (
    publisher_id  TEXT PRIMARY KEY,                       -- P-1
    name          TEXT NOT NULL,
    kind          TEXT NOT NULL CHECK (kind IN ('public body', 'news outlet', 'anonymous website')),
    website       TEXT NOT NULL UNIQUE,                   -- domain, used to recognise screenshots
    -- Pack rule: an anonymous website doesn't count on its own. Code reads this flag, not the kind text.
    counts_as_evidence BOOLEAN GENERATED ALWAYS AS (kind <> 'anonymous website') STORED
);

CREATE TABLE sources (
    source_id     TEXT PRIMARY KEY,                       -- S-02
    publisher_id  TEXT NOT NULL REFERENCES publishers,
    published_at  DATE NOT NULL,
    title         TEXT NOT NULL,
    url           TEXT NOT NULL UNIQUE,
    image_path    TEXT                                    -- source-images/S-02.png, for the pixel diff
);

-- One row per sentence. The AI and the rules refer to sentences by sentence_id ("S-02#1");
-- the quote shown to users is always read from here, never taken from model output.
CREATE TABLE source_sentences (
    sentence_id   TEXT PRIMARY KEY,                       -- S-02#1
    source_id     TEXT NOT NULL REFERENCES sources ON DELETE CASCADE,
    position      INT  NOT NULL CHECK (position >= 0),    -- 0-based, as in sources.json
    text          TEXT NOT NULL,
    tsv           TSVECTOR GENERATED ALWAYS AS (to_tsvector('english', text)) STORED,
    UNIQUE (source_id, position),
    CONSTRAINT sentence_id_format CHECK (sentence_id = source_id || '#' || position)
);
CREATE INDEX source_sentences_tsv_idx  ON source_sentences USING GIN (tsv);
CREATE INDEX source_sentences_trgm_idx ON source_sentences USING GIN (text gin_trgm_ops);

-- Tips from the tip line (claims.csv). A check can be run on a tip, or on ad-hoc input from the extension.
CREATE TABLE tips (
    tip_id          TEXT PRIMARY KEY,                     -- FC-301
    received_at     TIMESTAMP NOT NULL,                   -- local time, as in the pack
    channel         TEXT NOT NULL CHECK (channel IN ('whatsapp', 'facebook', 'x', 'email', 'tip form',
                                                 'video post')),
    submitted_by    TEXT NOT NULL CHECK (submitted_by IN ('reader', 'teacher', 'moderator', 'desk')),
    claim_text      TEXT,                                 -- can be empty (FC-307)
    attachment_path TEXT,                                 -- images/FC-302.png
    post            JSONB,                                -- who posted it: account, account_created, posted_at, source_given
    CONSTRAINT tip_has_content CHECK (claim_text IS NOT NULL OR attachment_path IS NOT NULL)
);


-- Accounts and billing

-- Prices and limits from docs/pricing.md (team assumptions, not market data).
CREATE TABLE plans (
    plan_id            TEXT PRIMARY KEY,                  -- free / pro / newsroom / school
    name               TEXT NOT NULL,
    price_eur          NUMERIC(8,2) NOT NULL CHECK (price_eur >= 0),
    billing_period     TEXT NOT NULL CHECK (billing_period IN ('month', 'year')),
    checks_limit       INT CHECK (checks_limit > 0),      -- NULL = unlimited
    image_checks_limit INT CHECK (image_checks_limit > 0),-- part of checks_limit; NULL = no extra cap
    limit_period       TEXT NOT NULL CHECK (limit_period IN ('day', 'month')),  -- Free counts per day
    reviewer_seats     INT CHECK (reviewer_seats >= 0),   -- NULL = every member
    has_review_queue   BOOLEAN NOT NULL,
    sort_order         INT NOT NULL,
    for_who            TEXT NOT NULL,
    features           TEXT[] NOT NULL
);

-- Who pays: a school, a newsroom or a platform. Limits apply per organisation.
CREATE TABLE organizations (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        TEXT NOT NULL,
    kind        TEXT NOT NULL CHECK (kind IN ('school', 'newsroom', 'platform', 'individual')),
    plan_id     TEXT NOT NULL REFERENCES plans DEFAULT 'free',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE users (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    org_id         BIGINT NOT NULL REFERENCES organizations,
    email          TEXT NOT NULL,
    password_hash  TEXT NOT NULL,                         -- bcrypt
    display_name   TEXT NOT NULL,
    role           TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'reviewer', 'admin')),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_lower_idx ON users (lower(email));


-- Checks

-- One check = one thing a user asked us to check (text, image, or both).
CREATE TABLE checks (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    org_id         BIGINT REFERENCES organizations,       -- NULL for a guest
    user_id        BIGINT REFERENCES users,               -- NULL for a guest
    guest_id       TEXT,                                  -- random browser ID (X-Guest-Id), Free plan
    tip_id         TEXT REFERENCES tips,                  -- set when the check runs on a pack tip
    origin         TEXT NOT NULL CHECK (origin IN ('extension', 'web', 'tip')),
    input_text     TEXT,
    image_path     TEXT,
    page_url       TEXT,                                  -- where the extension user saw it
    post           JSONB,                                 -- details of the post, as for tips.post
    transcript     TEXT,                                  -- OCR output for the image
    ocr_confidence NUMERIC(5,2),                          -- mean word confidence 0-100
    status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'done', 'error')),
    verdict        TEXT CHECK (verdict IN ('supported', 'contradicted', 'mixed', 'no_evidence')),
    needs_review   BOOLEAN NOT NULL DEFAULT false,
    review_reason  TEXT,
    error          TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    finished_at    TIMESTAMPTZ,
    CONSTRAINT check_has_input         CHECK (input_text IS NOT NULL OR image_path IS NOT NULL),
    CONSTRAINT user_or_guest           CHECK ((user_id IS NOT NULL AND org_id IS NOT NULL AND guest_id IS NULL)
                                              OR (user_id IS NULL AND org_id IS NULL AND guest_id IS NOT NULL)),
    CONSTRAINT done_check_has_verdict  CHECK (status <> 'done' OR verdict IS NOT NULL),
    CONSTRAINT review_has_reason       CHECK (NOT needs_review OR review_reason IS NOT NULL)  -- always say why a person must look
);
CREATE INDEX checks_org_month_idx    ON checks (org_id, created_at);   -- usage count for billing
CREATE INDEX checks_guest_idx         ON checks (guest_id, created_at) WHERE guest_id IS NOT NULL;
CREATE INDEX checks_review_queue_idx ON checks (org_id, created_at) WHERE needs_review;

-- A tip can contain several claims (FC-309: "12 e-buses AND free student travel").
CREATE TABLE check_claims (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    check_id    BIGINT NOT NULL REFERENCES checks ON DELETE CASCADE,
    position    INT NOT NULL,
    claim_text  TEXT NOT NULL,
    verdict     TEXT CHECK (verdict IN ('supported', 'contradicted', 'no_evidence')),
    unclear     TEXT,                                     -- e.g. "date 04/03 is ambiguous"
    reasons     TEXT[] NOT NULL DEFAULT '{}',             -- why this verdict, in plain words
    UNIQUE (check_id, position)
);

-- Which source sentence supports or contradicts a claim, who decided it and why.
CREATE TABLE evidence (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    claim_id     BIGINT NOT NULL REFERENCES check_claims ON DELETE CASCADE,
    sentence_id  TEXT   NOT NULL REFERENCES source_sentences,   -- FK = a source can't be invented
    stance       TEXT   NOT NULL CHECK (stance IN ('supports', 'contradicts')),
    decided_by   TEXT   NOT NULL CHECK (decided_by IN ('rules', 'ai')),
    counted      BOOLEAN NOT NULL,                        -- false for anonymous publishers
    reason       TEXT   NOT NULL,                         -- "Claim says 40%, source says 4 percent"
    match_score  REAL,                                    -- retrieval score
    UNIQUE (claim_id, sentence_id)
);

CREATE TABLE image_findings (
    id                 BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    check_id           BIGINT NOT NULL REFERENCES checks ON DELETE CASCADE,
    kind               TEXT NOT NULL CHECK (kind IN ('pixel_diff', 'text_diff', 'low_ocr_confidence')),
    compared_source_id TEXT REFERENCES sources,           -- S-02 for FC-302
    detail             TEXT NOT NULL,                     -- "'40%' differs from published '4%'"
    regions            JSONB,                             -- [{"x":..,"y":..,"w":..,"h":..,"words":"40%"}]
    overlay_path       TEXT                               -- image with red boxes
);

-- A person's decision on a check (the "hand the case to a person" part).
CREATE TABLE reviews (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    check_id     BIGINT NOT NULL REFERENCES checks ON DELETE CASCADE,
    reviewer_id  BIGINT NOT NULL REFERENCES users,
    decision     TEXT NOT NULL CHECK (decision IN ('confirm', 'change_verdict', 'send_to_reporter')),
    new_verdict  TEXT CHECK (new_verdict IN ('supported', 'contradicted', 'mixed', 'no_evidence')),
    note         TEXT NOT NULL DEFAULT '',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT change_has_note CHECK (decision <> 'change_verdict' OR note <> '')  -- say what is wrong
);

-- Every call the product makes to an AI model: what we asked, what came back. Lets us explain any result.
CREATE TABLE ai_calls (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    check_id       BIGINT REFERENCES checks ON DELETE SET NULL,
    step           TEXT NOT NULL,                         -- 'stance', 'ocr_fallback', ...
    model          TEXT NOT NULL,
    prompt         TEXT NOT NULL,
    response       JSONB,
    input_tokens   INT,
    output_tokens  INT,
    error          TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- Views

-- Sentences with their source and publisher: what the matcher and the API read.
CREATE VIEW sentence_context AS
SELECT ss.sentence_id, ss.text, ss.position,
       s.source_id, s.title, s.url, s.published_at, s.image_path,
       p.publisher_id, p.name AS publisher, p.kind AS publisher_kind, p.counts_as_evidence
FROM source_sentences ss
JOIN sources s USING (source_id)
JOIN publishers p USING (publisher_id);

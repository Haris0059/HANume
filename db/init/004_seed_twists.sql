-- Loads every twist the organisers hand out after the start: data/twists/<name>/ with
--   new-sources.json      sources like sources.json (publishers must exist, or come in new-publishers.csv)
--   new-publishers.csv    optional, same columns as publishers.csv
--   post.json             one tip, with the post's details (account, account_created, ...)
-- Runs after the sample pack; skips quietly when there are no twists.

DO $$
DECLARE
    root  CONSTANT TEXT := '/data/twists';
    dir   TEXT;
    path  TEXT;
    src   JSONB;
    tip   JSONB;
BEGIN
    IF (pg_stat_file(root, true)).size IS NULL THEN  -- a row IS NULL only if every field is
        RAISE NOTICE 'No twists at %, skipping.', root;
        RETURN;
    END IF;

    FOR dir IN SELECT d FROM pg_ls_dir(root) AS d ORDER BY d LOOP
        path := root || '/' || dir;

        IF (pg_stat_file(path || '/new-publishers.csv', true)).size IS NOT NULL THEN
            EXECUTE format($q$COPY publishers (publisher_id, name, kind, website)
                             FROM %L WITH (FORMAT csv, HEADER true, ENCODING 'UTF8')$q$,
                           path || '/new-publishers.csv');
        END IF;

        IF (pg_stat_file(path || '/new-sources.json', true)).size IS NOT NULL THEN
            src := pg_read_file(path || '/new-sources.json')::jsonb;
            INSERT INTO sources (source_id, publisher_id, published_at, title, url, image_path)
            SELECT s->>'source_id', s->>'publisher_id', (s->>'published_at')::date,
                   s->>'title', s->>'url', s->>'image'
            FROM jsonb_array_elements(src) AS s;

            INSERT INTO source_sentences (sentence_id, source_id, position, text)
            SELECT s->>'source_id' || '#' || (t.ord - 1), s->>'source_id', t.ord - 1, t.sentence
            FROM jsonb_array_elements(src) AS s,
                 jsonb_array_elements_text(s->'text') WITH ORDINALITY AS t(sentence, ord);
        END IF;

        IF (pg_stat_file(path || '/post.json', true)).size IS NOT NULL THEN
            tip := pg_read_file(path || '/post.json')::jsonb;
            INSERT INTO tips (tip_id, received_at, channel, submitted_by, claim_text,
                              attachment_path, post)
            VALUES (tip->>'claim_id', (tip->>'received_at')::timestamp, tip->>'channel',
                    tip->>'submitted_by', NULLIF(tip->>'claim_text', ''),
                    'twists/' || dir || '/' || NULLIF(tip->>'attachment', ''), tip->'post');
        END IF;

        RAISE NOTICE 'Twist % loaded', dir;
    END LOOP;
END
$$;

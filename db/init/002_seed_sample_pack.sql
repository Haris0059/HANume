-- Loads the hackathon sample pack into the reference tables.
-- docker-compose mounts ./data at /data. Unzip first: unzip data/sample-pack.zip -d data/
-- If the pack is missing, this script skips with a NOTICE instead of breaking the DB init.

DO $$
DECLARE
    pack  CONSTANT TEXT := '/data/sample-pack';
    src   JSONB;
BEGIN
    IF pg_stat_file(pack || '/sources.json', true) IS NULL THEN
        RAISE NOTICE 'Sample pack not found at %, skipping. Unzip data/sample-pack.zip and reset the DB.', pack;
        RETURN;
    END IF;

    EXECUTE format($q$COPY publishers (publisher_id, name, kind, website)
                     FROM %L WITH (FORMAT csv, HEADER true, ENCODING 'UTF8')$q$, pack || '/publishers.csv');

    src := pg_read_file(pack || '/sources.json')::jsonb;

    INSERT INTO sources (source_id, publisher_id, published_at, title, url, image_path)
    SELECT s->>'source_id', s->>'publisher_id', (s->>'published_at')::date,
           s->>'title', s->>'url', s->>'image'
    FROM jsonb_array_elements(src) AS s;

    INSERT INTO source_sentences (sentence_id, source_id, position, text)
    SELECT s->>'source_id' || '#' || (t.ord - 1), s->>'source_id', t.ord - 1, t.sentence
    FROM jsonb_array_elements(src) AS s,
         jsonb_array_elements_text(s->'text') WITH ORDINALITY AS t(sentence, ord);

    -- Empty CSV fields (FC-307 claim_text, attachments) load as NULL.
    EXECUTE format($q$COPY tips (tip_id, received_at, channel, submitted_by, claim_text, attachment_path)
                     FROM %L WITH (FORMAT csv, HEADER true, ENCODING 'UTF8')$q$, pack || '/claims.csv');

    RAISE NOTICE 'Sample pack loaded: % publishers, % sources, % sentences, % tips',
        (SELECT count(*) FROM publishers), (SELECT count(*) FROM sources),
        (SELECT count(*) FROM source_sentences), (SELECT count(*) FROM tips);
END
$$;

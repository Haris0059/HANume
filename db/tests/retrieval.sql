-- Retrieval baseline: Postgres full-text + trigram only (no rules, no AI). Shows top 3 sentences per tip.
-- Run: docker exec -i hanume-db psql -U hanume -d hanume < db/tests/retrieval.sql
WITH expected(tip_id, want) AS (VALUES
 ('FC-301','S-02#0'),('FC-302','S-02#1'),('FC-303','S-03#0'),('FC-304','S-03#2'),('FC-305','S-04#2'),
 ('FC-306','S-04#2'),('FC-307','S-04#0'),('FC-308','S-05#0'),('FC-309','S-01#1'),('FC-310','S-01#3'),
 ('FC-311','S-01#3'),('FC-312','S-06#1'),('FC-313','S-06#0'),('FC-314','S-07#1'),('FC-315','S-05#2'),
 ('FC-316','S-10#0'),('FC-317','S-01#4'),('FC-318','S-09#1')),
q AS (
  SELECT t.tip_id, coalesce(t.claim_text,'') AS claim,
         nullif(replace(plainto_tsquery('english', coalesce(t.claim_text,''))::text, '&', '|'),'')::tsquery AS tsq
  FROM tips t),
scored AS (
  SELECT q.tip_id, ss.sentence_id,
         round((coalesce(ts_rank_cd(ss.tsv, q.tsq),0) + word_similarity(q.claim, ss.text))::numeric, 3) AS score,
         row_number() OVER (PARTITION BY q.tip_id ORDER BY coalesce(ts_rank_cd(ss.tsv, q.tsq),0) + word_similarity(q.claim, ss.text) DESC) AS rk
  FROM q CROSS JOIN source_sentences ss)
SELECT e.tip_id, left(q.claim,45) AS claim, e.want,
       string_agg(s.sentence_id || ' (' || s.score || ')', ', ' ORDER BY s.rk) AS top3,
       CASE WHEN bool_or(s.sentence_id = e.want AND s.rk = 1) THEN 'top1'
            WHEN bool_or(s.sentence_id = e.want) THEN 'top3' ELSE 'MISS' END AS found
FROM expected e JOIN q USING (tip_id) JOIN scored s ON s.tip_id = e.tip_id AND s.rk <= 3
GROUP BY e.tip_id, q.claim, e.want ORDER BY e.tip_id;

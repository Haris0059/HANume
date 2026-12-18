-- Constraint tests: every block marked FAIL must print an ERROR; block 9 must print one row. Nothing is kept.
-- Run: docker exec -i hanume-db psql -U hanume -d hanume < db/tests/constraints.sql
\set ON_ERROR_STOP off
\set VERBOSITY terse
\echo '--- 1. evidence pointing to a sentence that does not exist (invented source) -> must FAIL'
BEGIN;
INSERT INTO checks (org_id,user_id,origin,input_text,status) VALUES (1,1,'web','test','pending');
INSERT INTO check_claims (check_id,position,claim_text) SELECT max(id),0,'x' FROM checks;
INSERT INTO evidence (claim_id,sentence_id,stance,decided_by,counted,reason) SELECT max(id),'S-99#0','supports','ai',true,'x' FROM check_claims;
ROLLBACK;
\echo '--- 2. check marked done without a verdict -> must FAIL'
INSERT INTO checks (org_id,user_id,origin,input_text,status) VALUES (1,1,'web','test','done');
\echo '--- 3. needs_review without a reason -> must FAIL'
INSERT INTO checks (org_id,user_id,origin,input_text,needs_review) VALUES (1,1,'web','test',true);
\echo '--- 4. check with neither text nor image -> must FAIL'
INSERT INTO checks (org_id,user_id,origin) VALUES (1,1,'web');
\echo '--- 5. unknown verdict value -> must FAIL'
INSERT INTO checks (org_id,user_id,origin,input_text,status,verdict) VALUES (1,1,'web','t','done','probably true');
\echo '--- 6. same email in different case -> must FAIL'
INSERT INTO users (org_id,email,password_hash,display_name) VALUES (1,'MINA@courier.example','x','dup');
\echo '--- 7. sentence_id that does not match source + position -> must FAIL'
INSERT INTO source_sentences (sentence_id,source_id,position,text) VALUES ('S-02#7','S-02',3,'fake');
\echo '--- 8. change_verdict review without a note -> must FAIL'
INSERT INTO reviews (check_id,reviewer_id,decision) VALUES (1,1,'change_verdict');
\echo '--- 9. a valid full check -> must SUCCEED (then rolled back)'
BEGIN;
INSERT INTO checks (org_id,user_id,tip_id,origin,input_text,status,verdict,needs_review,review_reason)
  VALUES (1,1,'FC-302','tip','Bus fares are going up 40% in January!!','done','contradicted',true,'Image differs from published page');
INSERT INTO check_claims (check_id,position,claim_text,verdict) SELECT max(id),0,'Bus fares go up 40% in January','contradicted' FROM checks;
INSERT INTO evidence (claim_id,sentence_id,stance,decided_by,counted,reason,match_score)
  SELECT max(id),'S-02#1','contradicts','rules',true,'Claim says 40%, S-02#1 says 4 percent',0.61 FROM check_claims;
SELECT c.tip_id, c.verdict, e.sentence_id, sc.text AS quote, sc.publisher, e.reason
FROM checks c JOIN check_claims cc ON cc.check_id=c.id JOIN evidence e ON e.claim_id=cc.id JOIN sentence_context sc USING (sentence_id);
ROLLBACK;
\echo '--- 10. check with both a user and a guest ID -> must FAIL'
INSERT INTO checks (org_id,user_id,guest_id,origin,input_text) VALUES (1,1,'g1','web','t');
\echo '--- 11. guest check without a guest ID -> must FAIL'
INSERT INTO checks (origin,input_text) VALUES ('web','t');

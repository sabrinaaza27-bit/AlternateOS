BEGIN;
DO $verify$
DECLARE uid text := gen_random_uuid()::text; wid text := gen_random_uuid()::text; pid text := gen_random_uuid()::text; eid text := gen_random_uuid()::text; tid text := gen_random_uuid()::text; bad_rejected boolean := false;
BEGIN
 IF (SELECT count(*) FROM pg_tables WHERE schemaname='alternateos') <> 21 THEN RAISE EXCEPTION 'Expected 21 existing-model tables'; END IF;
 IF EXISTS(SELECT FROM pg_tables WHERE schemaname='alternateos' AND (NOT rowsecurity OR has_table_privilege('anon',format('%I.%I',schemaname,tablename),'SELECT') OR has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'SELECT'))) THEN RAISE EXCEPTION 'Unsafe table exposure'; END IF;
 INSERT INTO alternateos.users VALUES(uid,uid||'@example.test','Transactional verification',null,null);
 INSERT INTO alternateos.workspaces VALUES(wid,uid,'Transactional verification');
 INSERT INTO alternateos.projects(id,name,target_url,owner_id,workspace_id) VALUES(pid,'Transactional verification','',uid,wid);
 INSERT INTO alternateos.experiments VALUES(eid,pid,now()::text,'{}');
 INSERT INTO alternateos.timelines VALUES(tid,eid,'inconclusive',null,'{}');
 INSERT INTO alternateos.artifact_registry VALUES(gen_random_uuid()::text,tid,'step-00.png','private-verification-path',0,now()::text);
 BEGIN
  INSERT INTO alternateos.artifact_registry VALUES(gen_random_uuid()::text,tid,'../secret','private-verification-path',0,now()::text);
 EXCEPTION WHEN check_violation THEN bad_rejected := true;
 END;
 IF NOT bad_rejected THEN RAISE EXCEPTION 'Invalid artifact name accepted'; END IF;
 IF (SELECT count(*) FROM alternateos.migrations) <> 10 THEN RAISE EXCEPTION 'Schema parity marker incomplete'; END IF;
END
$verify$;
ROLLBACK;
SELECT (SELECT count(*) FROM pg_tables WHERE schemaname='alternateos') AS table_count,
(SELECT bool_and(rowsecurity) FROM pg_tables WHERE schemaname='alternateos') AS all_rls_enabled,
(SELECT count(*) FROM alternateos.users) AS user_rows_after_rollback,
(SELECT count(*) FROM alternateos.experiments) AS experiment_rows_after_rollback,
(SELECT count(*) FROM pg_tables WHERE schemaname='alternateos' AND (has_table_privilege('anon',format('%I.%I',schemaname,tablename),'SELECT') OR has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'SELECT'))) AS client_readable_tables;

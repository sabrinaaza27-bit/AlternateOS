-- PostgreSQL form of the existing AlternateOS Store schema, migrations 1–10.
-- No local user data, execution records, secrets, fixture seeds, or Kiro metadata are imported.
-- The runtime Store remains SQLite until an async PostgreSQL adapter is integrated and verified.
CREATE SCHEMA alternateos;
REVOKE ALL ON SCHEMA alternateos FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA alternateos TO service_role;
SET LOCAL search_path = alternateos, pg_catalog;
CREATE TABLE migrations(version integer PRIMARY KEY);
CREATE TABLE users(id text PRIMARY KEY,email text NOT NULL UNIQUE,name text NOT NULL,password_hash text,github_id text UNIQUE);
CREATE TABLE workspaces(id text PRIMARY KEY,owner_id text NOT NULL UNIQUE REFERENCES users(id),name text NOT NULL);
CREATE TABLE projects(id text PRIMARY KEY,name text NOT NULL,target_url text NOT NULL,owner_id text REFERENCES users(id),workspace_id text REFERENCES workspaces(id),archived integer NOT NULL DEFAULT 0,created_at text NOT NULL DEFAULT '');
CREATE TABLE journeys(id text PRIMARY KEY,project_id text NOT NULL REFERENCES projects(id),document text NOT NULL CHECK(document::jsonb IS NOT NULL));
CREATE TABLE experiments(id text PRIMARY KEY,project_id text NOT NULL REFERENCES projects(id),created_at text NOT NULL,document text NOT NULL CHECK(document::jsonb IS NOT NULL));
CREATE TABLE timelines(id text PRIMARY KEY,experiment_id text NOT NULL REFERENCES experiments(id),status text NOT NULL,signature text,document text NOT NULL CHECK(document::jsonb IS NOT NULL));
CREATE TABLE butterfly_analyses(id text PRIMARY KEY,source_experiment_id text NOT NULL,source_timeline_id text NOT NULL,status text NOT NULL,created_at text NOT NULL,document text NOT NULL CHECK(document::jsonb IS NOT NULL));
CREATE TABLE healing_sessions(id text PRIMARY KEY,source_experiment_id text NOT NULL,status text NOT NULL,created_at text NOT NULL,document text NOT NULL CHECK(document::jsonb IS NOT NULL));
CREATE TABLE invariant_snapshots(id text PRIMARY KEY,experiment_id text REFERENCES experiments(id),invariant_id text NOT NULL,operator text NOT NULL,field text NOT NULL,expected text,label text,created_at text NOT NULL);
CREATE TABLE artifact_registry(id text PRIMARY KEY,timeline_id text REFERENCES timelines(id),name text NOT NULL CHECK(name IN ('screenshot.png','trace.zip') OR name ~ '^step-[0-9][0-9]\\.png$'),path text NOT NULL,size_bytes bigint,created_at text NOT NULL);
CREATE TABLE analysis_steps(id text PRIMARY KEY,analysis_id text REFERENCES butterfly_analyses(id),step_index integer NOT NULL,faults_tested text NOT NULL,signature_matched integer NOT NULL,experiment_id text REFERENCES experiments(id),created_at text NOT NULL);
CREATE TABLE regression_results(id text PRIMARY KEY,healing_id text REFERENCES healing_sessions(id),timeline_id text REFERENCES timelines(id),original_signature text,verification_signature text,outcome text NOT NULL CHECK(outcome IN ('resolved','persistent','new-failure','inconclusive')),verification_experiment_id text REFERENCES experiments(id),created_at text NOT NULL);
CREATE TABLE project_invariants(id text PRIMARY KEY,project_id text NOT NULL REFERENCES projects(id),document text NOT NULL CHECK(document::jsonb IS NOT NULL),created_at text NOT NULL);
CREATE TABLE sessions(token_hash text PRIMARY KEY,user_id text NOT NULL REFERENCES users(id),expires_at bigint NOT NULL);
CREATE TABLE api_tokens(token_hash text PRIMARY KEY,user_id text NOT NULL REFERENCES users(id),name text NOT NULL,expires_at bigint NOT NULL);
CREATE TABLE environments(id text PRIMARY KEY,project_id text NOT NULL REFERENCES projects(id),document text NOT NULL CHECK(document::jsonb IS NOT NULL));
CREATE TABLE github_connections(user_id text PRIMARY KEY REFERENCES users(id),document text NOT NULL CHECK(document::jsonb IS NOT NULL));
CREATE TABLE oauth_challenges(state_hash text PRIMARY KEY,user_id text REFERENCES users(id),browser_hash text NOT NULL,verifier text NOT NULL,expires_at bigint NOT NULL);
CREATE TABLE project_integrations(project_id text PRIMARY KEY REFERENCES projects(id),document text NOT NULL CHECK(document::jsonb IS NOT NULL));
CREATE TABLE target_authorizations(id text PRIMARY KEY,owner_id text NOT NULL REFERENCES users(id),origin text NOT NULL,document text NOT NULL CHECK(document::jsonb IS NOT NULL),UNIQUE(owner_id,origin));
CREATE INDEX timelines_experiment ON timelines(experiment_id);
CREATE INDEX timelines_signature ON timelines(signature);
CREATE INDEX butterfly_source ON butterfly_analyses(source_experiment_id);
CREATE INDEX healing_source ON healing_sessions(source_experiment_id);
CREATE INDEX invariant_snapshots_experiment ON invariant_snapshots(experiment_id);
CREATE INDEX artifact_registry_timeline ON artifact_registry(timeline_id);
CREATE INDEX analysis_steps_analysis ON analysis_steps(analysis_id);
CREATE INDEX regression_results_healing ON regression_results(healing_id);
CREATE INDEX project_invariants_project ON project_invariants(project_id);
CREATE INDEX sessions_user ON sessions(user_id);
CREATE INDEX environments_project ON environments(project_id);
CREATE INDEX projects_owner ON projects(owner_id,archived);
CREATE INDEX target_authorizations_owner ON target_authorizations(owner_id);
-- This is schema parity, not a claim that runtime persistence has migrated.
INSERT INTO migrations(version) SELECT generate_series(1,10);
DO $lockdown$
DECLARE item record;
BEGIN
  FOR item IN SELECT tablename FROM pg_tables WHERE schemaname='alternateos' LOOP
    EXECUTE format('ALTER TABLE alternateos.%I ENABLE ROW LEVEL SECURITY',item.tablename);
    EXECUTE format('REVOKE ALL ON TABLE alternateos.%I FROM PUBLIC, anon, authenticated',item.tablename);
  END LOOP;
END
$lockdown$;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA alternateos TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA alternateos TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA alternateos REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;


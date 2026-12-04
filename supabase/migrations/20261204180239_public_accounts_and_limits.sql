CREATE TABLE alternateos.account_identities(
  provider text NOT NULL CHECK(provider='google'),
  subject text NOT NULL,
  user_id text NOT NULL REFERENCES alternateos.users(id),
  PRIMARY KEY(provider,subject), UNIQUE(provider,user_id)
);
CREATE TABLE alternateos.rate_limit_windows(
  key text PRIMARY KEY,window_start bigint NOT NULL,hits integer NOT NULL CHECK(hits>0)
);
CREATE INDEX rate_limit_expiry ON alternateos.rate_limit_windows(window_start);
ALTER TABLE alternateos.account_identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE alternateos.rate_limit_windows ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON alternateos.account_identities,alternateos.rate_limit_windows FROM PUBLIC,anon,authenticated;
GRANT ALL ON alternateos.account_identities,alternateos.rate_limit_windows TO service_role;

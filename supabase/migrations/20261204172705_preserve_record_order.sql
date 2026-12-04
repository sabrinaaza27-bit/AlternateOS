ALTER TABLE alternateos.journeys ADD COLUMN _ordinal bigint GENERATED ALWAYS AS IDENTITY;
ALTER TABLE alternateos.environments ADD COLUMN _ordinal bigint GENERATED ALWAYS AS IDENTITY;
ALTER TABLE alternateos.target_authorizations ADD COLUMN _ordinal bigint GENERATED ALWAYS AS IDENTITY;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA alternateos FROM PUBLIC,anon,authenticated;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA alternateos TO service_role;

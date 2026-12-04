ALTER TABLE alternateos.artifact_registry DROP CONSTRAINT artifact_registry_name_check;
ALTER TABLE alternateos.artifact_registry ADD CONSTRAINT artifact_registry_name_check CHECK(name IN ('screenshot.png','trace.zip') OR name ~ '^step-[0-9][0-9][.]png$');


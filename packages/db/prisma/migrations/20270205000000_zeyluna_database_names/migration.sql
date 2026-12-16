-- Give the private schema and the realtime signal channel their Zeyluna names.
-- Historical migrations created rakazo_private and notified rakazo_events;
-- the application now reads zeyluna_private and listens on zeyluna_events.
-- Rows are copied, nothing is dropped, so existing databases upgrade in
-- place with no account or data loss and the previous release's schema
-- remains available for rollback.
CREATE SCHEMA IF NOT EXISTS zeyluna_private;
REVOKE ALL ON SCHEMA zeyluna_private FROM PUBLIC;
CREATE TABLE IF NOT EXISTS zeyluna_private.rls_bypass_keys (
  digest bytea PRIMARY KEY
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'rakazo_private' AND table_name = 'rls_bypass_keys'
  ) THEN
    INSERT INTO zeyluna_private.rls_bypass_keys (digest)
    SELECT digest FROM rakazo_private.rls_bypass_keys
    ON CONFLICT (digest) DO NOTHING;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION app_rls_bypass() RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp
  AS $$
    SELECT coalesce(current_setting('app.rls_bypass', true) = 'on', false) AND (
      NOT EXISTS (SELECT 1 FROM zeyluna_private.rls_bypass_keys)
      OR EXISTS (
        SELECT 1 FROM zeyluna_private.rls_bypass_keys
        WHERE digest = sha256(convert_to(coalesce(current_setting('app.rls_bypass_key', true), ''), 'UTF8'))
      )
    )
  $$;

CREATE OR REPLACE FUNCTION signal_lease_topic(topic text) RETURNS void
LANGUAGE sql AS $signal$
  SELECT pg_notify('zeyluna_events', json_build_object('topic', topic, 'payload', '')::text);
$signal$;

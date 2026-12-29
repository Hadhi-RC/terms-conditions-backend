-- Least-privilege application role for terms-conditions-service.
-- Enforces append-only guarantees on acceptance_record and audit_log
-- by granting only SELECT and INSERT (no UPDATE, DELETE, or TRUNCATE).

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'terms_app') THEN
    CREATE ROLE terms_app NOLOGIN;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO terms_app;

-- Standard read/write tables
GRANT SELECT, INSERT, UPDATE, DELETE ON
  tenants,
  admin_users,
  admin_user_tenant,
  refresh_token,
  invite_token,
  agreement,
  agreement_version
TO terms_app;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO terms_app;

-- Append-only tables: SELECT and INSERT only
REVOKE ALL ON acceptance_record, audit_log FROM PUBLIC;
REVOKE ALL ON acceptance_record, audit_log FROM terms_app;
GRANT SELECT, INSERT ON acceptance_record, audit_log TO terms_app;
GRANT USAGE, SELECT ON SEQUENCE acceptance_record_id_seq, audit_log_id_seq TO terms_app;

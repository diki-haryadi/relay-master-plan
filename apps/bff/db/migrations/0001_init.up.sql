CREATE TABLE IF NOT EXISTS audit_log (
    id     TEXT PRIMARY KEY,
    action TEXT        NOT NULL,
    target TEXT        NOT NULL,
    result TEXT        NOT NULL,
    sev    TEXT        NOT NULL,
    actor  TEXT        NOT NULL,
    role   TEXT        NOT NULL,
    at_ms  BIGINT      NOT NULL,
    trace  TEXT        NOT NULL,
    ip     TEXT        NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_log_at_ms ON audit_log (at_ms DESC);

CREATE TABLE IF NOT EXISTS tenants (
    id      TEXT PRIMARY KEY,
    name    TEXT        NOT NULL,
    plan    TEXT        NOT NULL,
    status  TEXT        NOT NULL,
    users   INTEGER     NOT NULL DEFAULT 0,
    domains TEXT[]      NOT NULL DEFAULT '{}',
    region  TEXT        NOT NULL,
    created TEXT        NOT NULL
);

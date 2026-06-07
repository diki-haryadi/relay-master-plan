-- name: AppendAudit :exec
INSERT INTO audit_log (id, action, target, result, sev, actor, role, at_ms, trace, ip)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10);

-- name: ListAudit :many
SELECT id, action, target, result, sev, actor, role, at_ms, trace, ip
FROM audit_log
ORDER BY at_ms DESC
LIMIT $1;

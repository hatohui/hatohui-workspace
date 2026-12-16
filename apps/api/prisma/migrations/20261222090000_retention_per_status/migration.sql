-- System limits per status (#114). Existing values are left alone.
INSERT INTO "SystemParameters" (id, type, scope, value, "updatedAt") VALUES
  ('retention_completed_default', 'art.commission.retention.completed.default', 'ART', '30', now()),
  ('retention_completed_max', 'art.commission.retention.completed.max', 'ART', '365', now()),
  ('retention_cancelled_default', 'art.commission.retention.cancelled.default', 'ART', '30', now()),
  ('retention_cancelled_max', 'art.commission.retention.cancelled.max', 'ART', '365', now()),
  ('retention_declined_default', 'art.commission.retention.declined.default', 'ART', '7', now()),
  ('retention_declined_max', 'art.commission.retention.declined.max', 'ART', '90', now())
ON CONFLICT ("type", "scope") DO NOTHING;

-- The old single setting becomes the artist's value for completed orders.
-- The old row is kept, so rolling back loses nothing.
INSERT INTO "UserSetting" (id, "userId", type, scope, value, "createdAt", "updatedAt")
SELECT 'ret_' || id, "userId", 'art.commission.retention.completed', scope, value, now(), now()
FROM "UserSetting"
WHERE type = 'art.commission.retentiondays' AND scope = 'ART'
ON CONFLICT ("userId", type, scope) DO NOTHING;

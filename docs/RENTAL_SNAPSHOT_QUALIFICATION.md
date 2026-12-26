# Rental cloud snapshot qualification

The owner cloud subscriptions in `studio-store.tsx` are limited to 200 products, 200 inventory holds, and 100 orders. The current consumer receives arrays and loaded booleans, but not the Firestore source metadata, query completeness, or project/owner identity together with each snapshot. A loaded array is not proof that a missing ID was deleted.

This conservative guard rejects known limit-sized snapshots, and rejects proposed adoptions that would omit any local record. Existing pending-set reconciliation and non-destructive additions/updates continue. The owner's existing notice persists while a known rejection is active, with availability marked unconfirmed. Adding to a local preview quote or committing catalog/holds/orders is disabled until the rejected snapshot is resolved; existing selections and drafts are retained, and explicit cart removal is allowed. No migration, cleanup, or remote deletion is performed. If an omission is a legitimate cloud deletion, a complete and attributable snapshot must be obtained before it can be applied; the existing local record is intentionally retained in the meantime. A count below the query limit does not prove completeness, particularly after filtering sample orders. The guard makes no claim of live availability or full account isolation.

## Next coordinated change

Identity and completeness must travel alongside each snapshot, before the rental store admits destructive reconciliation:
- Use deployment, Firebase project/database identity, authorized owner and per-subscription generation; reject stale results on identity changes.
- Qualify server-confirmed, complete collections (including empty), distinguishing pending writes, cached data, errors, and partial/limited pages.
- Page with stable cursors, retaining full collection status; never treat per-page omissions as deletes.
- Move owner-specific records and outbox to explicitly scoped storage with a recovery/migration plan that preserves old unscoped data. Do not copy records into a new account or delete the old queue by default.
- Test account changes, offline startup, concurrent edits, quota failures, exact-limit counts and confirmed empty collections against synthetic data.

Until these are in place, don't interpret this guard as permission to enable client release or account/project switching.

Focused tests: `node --experimental-strip-types --test scripts/test-rental-snapshot-policy.mjs` (Node 22).

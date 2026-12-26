# Owner persistence qualification (offline foundation)

This is a contract, not a migration, and it is deliberately **not wired into existing preview**. No UI, Firebase rules, connection settings, data or release gate changes. The #5 non-null release gate remains closed.

The current owner stores use global browser keys (studio-store, studio-data, studio-preferences, studio-outbox, quote-requests, rental-store). Outbox owner IDs do not establish the project or deployment identity. Changing the owner scope before all consumers are migrated could cause data from the prior project to be adopted, queued or presented as authoritative.

The new pure adapter uses one explicit tuple: deployment ID, Firebase project ID, database ID (including `(default)`), verified owner UID. It permits only named owner areas. A scope must be derived from the actual selected manifest and current verified Auth session; the adapter's `verified` flag is not authentication. Each operation checks the current tuple and a fresh runtime authentication-session epoch (not part of the durable namespace); an invalidated handle stays revoked. Legacy global values are logically quarantined: the new adapter never reads, writes, copies or deletes them. Its status returns only named areas detectable by key name. No automatic destructive cleanup, export, transfer or migration. Existing preview still uses its previous stores unchanged.

## Remaining qualification, before any release gate change

1. Identify all owner and public stores, browser caches, IndexedDB and SDK persistence. Include public website content and domain/role boundaries; classify every storage key. Never apply an owner scope to anonymous customer state.
2. Wire the runtime to one selected deployment, same Firebase app/database/Auth, explicit owner identity, and remount all providers and cancel stale asynchronous work on a scope change. Verify that no legacy global producer or consumer bypasses the new owner adapter, including outbox, snapshot adoption, forms and recovery.
3. Quarantine existing global records in place. Owner-reviewed recovery requires an explicit export/approval, source-to-target provenance, non-destructive conflict handling and rollback. No automatic promotion into a new Firebase project.
4. Qualify separate staging/client synthetic projects using Firebase Auth/Firestore/Storage emulator and distinct test accounts. Test signed-out, wrong project, wrong UID, wrong role, network interruption, stale callbacks and queue replay; verify photo approval/hash/immutable private paths and versioned metadata commit. No real data.
5. Verify Nathan's staging only using approved synthetic data and an owner/customer session with expected permissions; prove data round trips and that package release contains no client data or old project identifiers. Keep separate owner and customer scopes.
6. Sonia chooses her independent project, owner account, bucket and domain. No test records or pending writes transfer. Optional Axiom has independent opt-in and its own private state. Remove the release gate only after independent review of all integration and deployment evidence.

Run the pure fixture check with `node --test scripts/test-owner-persistence-scope.mjs`. This does not prove Firebase authorization or multi-tab concurrency; integration and emulator tests still required. No endpoint was called.

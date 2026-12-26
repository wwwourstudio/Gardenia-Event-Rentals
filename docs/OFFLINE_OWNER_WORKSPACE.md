# Offline owner workspace transaction reference

Run `node --test scripts/test-offline-owner-workspace.mjs scripts/test-owner-persistence-scope.mjs` using Node with Web Crypto and structuredClone.

This is a new isolated, synthetic-only data path on the #29 persistence foundation; no current site component imports it. The test harness uses a disposable Map-backed storage and synthetic scopes, inventory labels and quote references. It calls no endpoint, reads no actual account data, has no Firebase SDK, does not reserve stock, and never marks email, payment, upload or cloud delivery.

A single scoped state value contains inventory, quote references, and a revision-matched pending queue. A synchronous successful save commits the complete batch and queue in one storage write, never as separate independent storage writes. The workspace checks exact expected version and record schema, verifies references, blocks orphan or invalid batches, and preserves existing durable bytes when storage or parsing fails. A synthetic acknowledgement must match the operation ID, record ID, kind and exact revision; late or repeated acknowledgement is harmless and cannot erase a newer edit. A fresh authenticated session can reopen its existing scope; different deployment/project/database/owner state is independent.

This is a deliberately single-writer reference. Local storage is not a multi-tab transaction system, and a mock "verified" scope is not authentication. No production store has migrated, no legacy records are copied or deleted, and #5 remains closed. Before using a real backend:

- Replace the serialized synthetic workspace with reviewed real schemas and transactional durable storage, including multi-tab concurrency, version checks and durable queue recovery.
- Bind current scope/session epoch to the verified owner Auth session and selected manifest; separate anonymous/customer ingress from owner state.
- Replace synthetic acknowledgements with independently verified exact provider receipts and the actual outbox contract; use runtime Firestore rules and transaction authorization.
- Run emulator and staging tests in an isolated synthetic project as specified in the release ownership audit.

Do not reuse this reference to import legacy owner records or claim cloud sync. Its value is a real, bounded executable path demonstrating non-destructive scoped transaction and queue behavior before touching Firebase.

# Product photo storage transaction contract (synthetic qualification)

This additive reference executes the #11 preflight with an injectable synthetic provider only. No Firebase SDK, network, UI integration, customer image data, public asset, paid provider or credential is used. The #5 release guard remains closed. Run:

`node --test apps/vite/client/lib/product-photo-storage-preflight.test.mjs apps/vite/client/lib/product-photo-storage-adapter.test.mjs`

The synthetic test fixtures have image signature bytes only, not photos. The adapter copies selected Uint8Array bytes, checks size and file signature, computes actual SHA-256, and produces a proposed snapshot. It does not create writable objects before exact approval. Approval is scoped to the owner/deployment/project/database/bucket/session epoch plus product revision and exact photo descriptors. Only one to four photos, up to 8 MiB each, JPEG/PNG/WebP signatures; no data URLs. Content signature checking is not complete image validation.

The adapter requires an explicit qualified-owner-role field in the supplied synthetic context. In real qualification that identity must come from trusted selected deployment and the same verified Auth session as Firestore, never local/browser values. It checks scope before and after every awaited operation and revokes stale handles. Product version is checked before upload.

The injected provider contract is:

- `readProductVersion(scope, productId)`: authoritative current product revision.
- `createPrivateIfAbsent(scope, intent, bytes)`: immutable conditional create or already-existing immutable generation. Never overwrite an existing object.
- `readPrivateObject(scope, path)`: authenticated owner-specific bytes plus generation, project, bucket, owner, private flag and media type. No public bearer URL.
- `commitProductManifest(scope, {productId, expectedProductVersion, photos})`: transactional compare and commit of independently verified manifest against exact revision; preserve all prior originals.

The adapter writes source originals before derived catalog copies, independently rehashes returned private bytes, verifies identity/metadata/generation and commits metadata only after every verified upload. A failed readback, stale scope or metadata conflict preserves created objects and blocks subsequent operations; no destructive cleanup. An immutable retry verifies existing object generations before commit. A production adapter needs durable reconciliation of uncertain creates/commits and explicit owner-visible recovery.

Before wiring real Firebase Storage into Products, implement and independently qualify the actual conditional immutable create, owner-bound private read, content validation/full decoding, receipt readback, Firestore CAS and storage rules using separate synthetic owner/project fixtures. No verification can be inferred from a provider boolean or untrusted browser object. Current executable adapter rejects any non-synthetic provider. No published derivatives or generative AI image feature is part of this change; “Fix with AI” requires a separate qualified capability and original-retention workflow.

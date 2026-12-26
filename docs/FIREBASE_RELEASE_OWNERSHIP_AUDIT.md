# Firebase release readiness: ownership and storage audit

Source basis: integrated preview #12 at `82d2513e5cdeb22f88d7bdb8b0f976cdb212be36`, owner persistence foundation #29 at `d77b42ab59c1460db5450e56fdcb9d8a9c859eb5`. This audit read 62 exact source files, selected from storage-related candidates found on the separate UI repair checkout. It identifies known consumers and an acceptance matrix; **not** a complete proof that no other storage path exists. No customer data, deployment, Firebase write, authentication or production rule changes.

## Current blocking dependencies

- `App.tsx:91–101`: public website, studio, rental, gallery, journal, and related providers are mounted together. Owner route protection alone does not remount or scope these providers. A safe integration must expose an explicit verified scope to owner stores, keep the anonymous customer graph separate, and cancel subscriptions/async saves before leaving a scope.
- `studio-data.ts:5–20`: generic local storage and captureLocalInquiry currently share global clients/messages between public inquiry capture and owner operations. Separate the public submission outbox from owner ingestion; use approved server delivery and a generated request/reference ID. Do not automatically promote anonymous local drafts into a signed-in owner's records.
- `studio-store.tsx`, `rental-store.tsx`, `quote-requests.ts`, `rental-integrity.ts`, `studio-record-version.ts`, `studio-outbox.ts`, `local-batch.ts`: all read/write/adopt records directly or through helpers. A one-file namespace change would bypass producers, version checks or queue acknowledgements. Existing snapshot/cache and pending-write safeguards must remain.
- `firebase.ts:12,32–39` binds the developer app and database; `deployment-resolver.ts` and `vite.config.ts:8–11` block non-null released configs deliberately. Do not remove that block just because a synthetic manifest passes.
- `firestore.rules:30–39,178–259` has an ownership/authentication and bootstrap policy; require an independently qualified client owner role and remove test-specific bootstrap identity in the client deployment. A matching UID, verified email or browser configuration is not itself the entire owner-role qualification.
- `product-photo-storage-preflight.mjs` is an offline contract, not upload. No Storage rules, upload adapter, bucket qualification or public image publication path yet. Private originals and owner metadata require distinct authorization.

## Known storage ownership register

These are names and source references, not data. Classify all dynamic keys, SDK IndexedDB databases and storage events in the final exact checkout before enabling a release. Legacy values stay in place and may only be handled by a separate reviewed owner recovery process.

| Key(s) / state | Source consumers | Target owner |
|---|---|---|
| gardenia-studio-clients-v1, gardenia-studio-messages-v1 | studio-data, studio-store, ContactInquiry, checkout/quote capture | Owner namespace, public ingress strictly separate |
| gardenia-quote-requests-v1 | quote-requests, studio-store, quote/request flows | Owner queue only after confirmed ingress |
| gardenia-products-v1, gardenia-inventory-blocks-v1, gardenia-orders-v1 | rental-store, studio-store, rental-integrity, InventoryHoldForm | Owner namespace; public catalog is reviewed read-only release, not owner local cache |
| gardenia-cloud-outbox-v1 | studio-outbox, studio-store | Owner + deployment/project/database identity; queue and acknowledgement preserve exact revision |
| gardenia-settings-v1, gardenia-connections-v1, gardenia-rental-categories-v1 | studio-preferences, rental-store, EmailSettingsPanel | Owner namespace; no prior account endpoint fallback |
| gardenia-notifications-v1 | rental-store, SettingsOperations | Owner namespace; retain uncertain delivery status |
| gardenia-import-inventory-sheet-35e7dc2d-v1, gardenia-product-sheet-v1 | inventory-sheet, rental-store, ProductImport | Owner draft/provenance; no reimport or overwrite on scope migration |
| gardenia-firebase-public-v1 | studio-store, account connection | Test preview setting only; production runtime driven by locked manifest |
| gardenia-admin-workspace-v2, gardenia-workspace-recents-v1, gardenia-product-view, sidebar collapsed/groups | admin-workspace, workspace-recents, Products, OwnerLayout, OwnerSidebar | Owner-local view preferences, not business authority |
| gardenia-journal-v1, gardenia-gallery-library-v2, gardenia-gallery-library (IndexedDB), gallery automation and consolidated collections | journal-store, gallery-store, gallery-automation-context, gallery-consolidation | Owner draft/gallery originals; reviewed public release is separate |
| gardenia-compass-scenarios-v1, gardenia-ops-endpoint-v1, gardenia-ops-connection-check-v1, gardenia-ops-decisions-v1, gardenia-ops-audit-v1, gardenia-ops-feedback-v1 | SceneSimulator, operations-context | Owner-only decisions and endpoint configuration, independently qualified; never use test links in client |
| gardenia-ga4-report-imports-v1, gardenia-site-config-v1, gardenia-consented-visits-v1, gardenia-analytics-consent-v1, gardenia-visit-session | analytics-reports, site-analytics, VisitorConsent, AnalyticsSettingsForm, AnalyticsImport | Site/deployment reporting configuration, separate consented visitor data; never inherit test tracking |
| gardenia-browser-jepa-v1, gardenia-jepa-automatic-v1, gardenia-intelligence-learning-v1, gardenia-jepa-staff-review-v1, gardenia-jepa-review-v1, gardenia-explicit-guidance-v1, gardenia-explicit-feedback-v1 | browser-jepa, browser-jepa-model, gardenia-intelligence, moderation/review, recommendation memory, SignalReview | Owner or consenting visitor by actual signal origin; optional Axiom/JEPA state must not become cross-client training by default |
| gardenia-contact-draft-v2, gardenia-custom-brief, gardenia-quote-request-v2, gardenia-quote-reference-v2, gardenia-checkout-phone | ContactInquiry, CustomPiecesForm, useQuoteRequest, useCheckoutFlow | Visitor/session draft; not owner data or payment authority |
| gardenia-cart-v1, gardenia-date-v1, gardenia-address-v1, gardenia-event-plan-v1, gardenia-planning-checklist-v1, gardenia-origin:* | rental-store, EventPlanTools, use-brief-pdf, delivery | Visitor/session planning, location/private data; separate from owner records |
| gardenia-customer-details-v1:<uid> | ProfileSettings | Customer identity plus project/deployment; never UID alone |
| gardenia-atelier-boards-v1, gardenia-atelier-inquiry-v1, gardenia-celebration-notebook-v1, gardenia-inquiry-board-v1, gallery favorites/taste/last-curated-photos | atelier-boards, celebration-notebook, inquiry-board, GalleryAlbum, gallery-curation | Visitor/session or actual authenticated customer; scope based on provenance |
| gardenia-studio-preview | public-website | Explicit test preview setting only; no production authorization |

Do not treat this register as authorization to migrate. A key may have both owner and customer consumers; split their behavior before assigning an owner namespace. The owner adapter in #29 recognizes only its first 11 qualified owner areas.

## Firebase authoritative schema

`firestore.rules` and `firebase-blueprint.json` currently describe exactly six owner collections:

| Collection below owners/{ownerId} | Canonical identity and critical data |
|---|---|
| clients | client ID, owner ID, contact/profile and lifecycle |
| messages | message ID, owner ID, client association, body and local status |
| quoteRequests | request ID, owner ID, source/lifecycle, event/rental and delivery information |
| orders | order ID, owner ID, date/status, pricing, deposits, payments and rental lines |
| products | product ID, owner ID, category, price/stock, photos and availability status |
| inventoryBlocks | block ID, owner ID, product association, dates and quantity |

No authoritative cloud collection is demonstrated for gallery/editorial drafts, analytics, email threads, photo blobs, JEPA notes, site release version or owner roles in this schema. These need separate owner-reviewed contracts rather than implied persistence. Public site content comes from a reviewed release artifact; it does not make the browser cache current inventory. Gmail server/OAuth remains separate and owner-consented.

## Acceptance matrix before opening the non-null release gate

All tests must use a fresh disposable browser profile, isolated synthetic staging/project fixtures, and no real client records.

| Phase | Required passing evidence |
|---|---|
| Source/manifest | Build uses immutable project, app, database, bucket, deployment identity; old test owner/project not in client release; no browser override; exact source revision and build success |
| Session/role | Separate owner and customer authenticated sessions and signed-out gates; server-side owner role verified; no stale mounted providers/callbacks after expiry or switch; owner/customer local state separated |
| Store/queue | Every producer and reader uses matching scope; no legacy global reads by release owner graph; different project, database, owner or deployment preserves old records while opening a distinct scope; session epoch revokes handles; queue exact revision and idempotency survive offline/reconnect/quota and late acknowledgement; no implicit legacy import |
| Snapshot | Distinguish authoritative empty, complete, partial, paginated, pending and cached/error; no destructive overwrite or inaccurate availability; real zero inventory behavior proven in emulator |
| Firestore | Reviewed role/ownership rules compiled in emulator; six collections roundtrip with synthetic authorized records only; all negative permission cases fail closed; no client reads of owner drafts |
| Storage | Reviewed private owner object rules and authenticated upload/read; content type/length/hash and immutable object creation verified; version-matching metadata commit and orphan reconciliation; private originals never exposed via public bearer URL; reviewed public catalog derivative publication separate |
| Public intake | Customer/anonymous inquiry routes into approved bounded submission path with reference/idempotency; exact quote and inventory fields retained; local drafts no longer masquerade as owner inbox; no test emails or payments |
| Release smoke | Nathan's separate staging project only: explicit synthetic owner/customers; check existing UI, catalog, inquiry, quotes, orders, photos, publish preview, and offline sync, no real charges or external communications; exact build passes independent readback |
| Client handoff | Sonia supplies independently owned Firebase project/role/bucket, domain and optional Gmail consent; no stage data, browser storage, test queue, credentials or ownership inherited; separate opt-in Axiom; reviewed deployment and rollback evidence |

## Emulator feasibility at audit time

Cloud computer had Node 24.24, Java 21 and a Firebase browser SDK checkout, but no Firebase CLI, cached emulator binaries, rules-unit-testing package, firebase.json or storage.rules. The exact GitHub source contains `firestore.rules` and a blueprint; it is not an emulator acceptance result. Installing pinned tools and reviewed rules/emulator-only configuration in an isolated authorized workspace is a prerequisite. Use synthetic-only test project IDs, loopback hosts, explicit emulator SDK connections, and refuse any real project/endpoint by configuration. Do not deploy rules or make cloud writes during qualification.

Pure verification already performed: 19 in-memory source fixture tests plus ten handoff checks against #12; six owner persistence tests against #29. None establish live authentication, authorization, durability, file upload, or customer isolation. Build release gate remains closed.

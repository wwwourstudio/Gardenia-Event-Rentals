# Deployment profile isolation

`apps/vite/client/lib/deployment-config.json` is the single public profile selector. The checked-in explicit `firebase: null` selects a developer preview and preserves its existing browser account and analytics settings. The root `firebase-applet-config.json` remains the preview SDK's developer configuration; it is not a client release profile. Keep the existing test preview configuration and data unchanged.

A non-null manifest describes a candidate client release. The pure resolver makes that candidate authoritative for public account and analytics selection; incomplete or malformed releases cannot fall back to browser settings. The application build and developer server deliberately reject **all** non-null candidates until the owner data path is migrated and qualified. A mismatched owner/customer SDK identity is rejected first; matching IDs alone are not a qualification.

Before enabling production:
- Scope browser persistence, draft records, and the cloud outbox by deployment/project and authorized owner; preserve existing pending data. Test recovery and account switch behavior using a separate preview origin and synthetic fixtures.
- Lock owner configuration to the qualified deployment rather than stale browser overrides; include database identity when checking the SDK connection.
- Confirm client ownership of Firebase/Google Analytics, release public settings, and consent boundary independently.
- Disable the release guard only after those checks pass. Do not reuse an old test origin, local storage, or account for the client.

No secrets or client project values are included in this change. No UI redesign, endpoint calls, migrations, or automatic publication.

Regression check: `node --experimental-strip-types --test scripts/test-deployment-resolver.mjs` (Node 22).

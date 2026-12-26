# Axiom site qualification — Gardenia pilot

Use this as the release evidence contract for a repeatable Axiom / JEPA qualification pass. No new interface is required. A single coordinator decomposes a site's existing workflows into bounded checks, instances workers only for specific independent checks, and reassembles concise evidence. A human controls release and external actions.

## Evidence from Gardenia

Baseline: Nathan's Gardenia test build, `gardeniaeventdecor.ai.studio`, December 2026. Do not confuse a deployed site observation with a local checkout result or real customer records. The observed release source SHA is not independently attested. The following is the coordinator's reported click-through baseline, not results of this script.

| Workflow / route | Reported live observation | Qualification boundary |
|---|---|---|
| Home `/` | Entry point and public navigation visited | Verify familiar design and mobile layout; no screenshot similarity invented |
| Rentals `/rentals`, `/rentals/:productId` | 25 listed product detail/card journeys and pagination exercised | Verify catalogue links and searchable public data, not stock held for an event |
| ATLAS / ATELIER, `/inspiration`, `/compass-tools` | Planning/recommendation surfaces exercised | Recommendations are suggestions; no provider inference, inventory commitment, or customer account verified |
| Quote and checkout `/quote`, `/checkout` | Three existing steps exercised to review | No actual order, confirmed booking, customer notification, payment or receipt; final submission is out of scope |
| Owner workspace `/dashboard` | All 17 existing owner navigation links exercised while signed out | Navigation and sign-in gate only; owner-private records and live Firestore sync unknown |
| Planner `/planner` | 150 guests / 8 per table → 19 tables | Arithmetic, not venue capacity or inventory |
| Search | Existing search exercised | Confirm useful results and empty state; no access to private records |
| Contact/design wizard `/contact`, `/request-quote` | Existing mailto fallback observed | Draft only; external delivery, inbox receipt and CRM persistence unknown |
| Gallery `/gallery`, `/gallery/:galleryId` | SPA gallery transition defect observed | Failure remains open until reproduced and fixed on same target release; test SPA transition as well as deep link |
| PDF | Coordinator exercised PDF path | Output content/format and real delivery not assumed; verify file only in isolated profile with synthetic inputs |

The canonical 17 owner link destinations are `/dashboard` plus `quotes`, `orders`, `calendar`, `clients`, `email`, `products`, `categories`, `gallery`, `journal`, `website`, `intelligence`, `analytics`, `atelier`, `connections`, `data`, and `settings`. Nested editor paths are separate, not additional menu items.

## Repeatable qualification

1. Establish one approved site, repository, branch SHA, build/runtime versions, public preview origin, and prior accepted reference. Record whether the deployed commit is attested. Create a release-specific manifest from actual router, navigation registry and primary user entry points; never blindly crawl, discover hidden URLs, or probe third parties. Keep a bounded finite route/action list, expected output and safe stopping point.
2. Freeze existing UI and business flow. Build and typecheck an isolated checkout. Use a fresh browser context and synthetic data, first against static loopback preview with outbound requests and all non-GET/HEAD traffic blocked, service workers disabled, no production accounts or stored cookies. Check public positive route landmarks and known-invalid public route recovery, actual link navigation, one mobile viewport, duplicate DOM ids, console/runtime errors, calculator invariants, empty state, quote steps and local PDF. Report coverage counts, missing data and failures rather than a fake overall pass. This repository's optional harness is deliberately smaller than the manual manifest. It is not evidence of backend security or authenticated behavior.
3. For a specifically authorized live release, perform a separate bounded public click-through, with real submissions and agent site edits disabled. Public navigation, filters, synthetic local-only planning fields and review screens only; don't click Pay, Send, Reserve, Confirm request, Publish, Delete, provider test, sign-in, download personal records, or external mailto links. Stop before actions that could persist server-side. A live test with sensitive or paid operations requires the owner's separate authorization, dedicated sandbox accounts, explicit fixtures, and scope. Never use real customer information in tests or retain emails, payment IDs, credentials or private payloads in artifacts. Browser-reachable does not mean authenticated or backend-verified.
4. Capture structured checks: `runId, site, sourceSha, deployedRevision (or null), environment: local|live, browser, viewport, checkId, route, expected, observation, status: pass|fail|blocked|unknown, durationMs, artifactRef (redacted), scope`. Only use source/fixture-grounded facts; distinguish observed, local reproduction, code inspection, hypothesis, and unknown. When a failure occurs preserve minimal reproducible steps, owner-approved scope, console error class and before/after evidence. Each instance proposes a bounded fix, with separate code review and deterministic retest. Axiom advises; never auto-submit, publish, bypass authentication, retry charges or self-authorize a fix.
5. Repeat same fixture and viewport on candidate and accepted baseline, including first route, one same-document transition and back navigation. Measure deterministic route success count, runtime errors, no unintended writes, duplicate DOM IDs, task completion, and elapsed UI readiness times under identical conditions. Browser timings only compare matched environment and revision, not live vs loopback. Record medians over at least three repeats for timing claims; network-blocked image/provider behavior is expected and not a real performance measurement. Avoid design changes unless explicitly requested.
6. Promotion requires typecheck, production build, required unit/integration tests, all critical route/flow assertions green, unchanged owner-approved layout, and actual release source attestation. No transactions or secret changes are part of this gate. Unknown integration capabilities stay labeled unavailable/unverified. A critical failure or unintended request blocks promotion; preserve the last accepted SHA and preview, revert only the scoped candidate patch through the standard reviewed rollback. Do not auto-deploy or revert a user's unrelated change.

## Local harness

Run the scripts from an isolated, disposable checkout using the existing Node 22 + Vite build. Playwright is an optional **separate** development tool, not an application/runtime dependency; install it in a temporary directory with the owner-approved environment, or point to an existing absolute module directory. Supply an existing Chrome executable. Start `npm run preview --workspace apps/vite -- --host 127.0.0.1 --port 41793` after `npm run typecheck && npm run build`.

```sh
AXIOM_PLAYWRIGHT_MODULE=/absolute/path/to/playwright-core/index.mjs \
AXIOM_BROWSER=/absolute/path/to/chrome \
node scripts/qualify-gardenia-local.mjs
```

The harness is constrained to the fixed loopback preview port. It does not access live production, authenticate, submit a form, create a booking, process a payment, write to Firestore or invoke a provider. The browser context is discarded. A nonzero exit means an asserted local check failed; read the individual observations. Use the full manual manifest to cover the other workflows and all authenticated/transactional unknowns separately.

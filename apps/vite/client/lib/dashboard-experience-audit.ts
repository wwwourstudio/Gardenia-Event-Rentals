import { adminNavigation } from "./admin-navigation";

/** A source-review record, deliberately separate from executable checks. */
export const dashboardExperienceAudit = {
  status: "Source review · browser verification pending",
  method: "Reviewed the Studio route registry, page structures, shared workspace styles, record selection, modal lifecycles, publishing language and saved-data recovery. This is not an end-to-end test or a security certification.",
  routes: adminNavigation.map(item => ({ to: item.to, label: item.label, className: item.className })),
  additionalCoverage: ["/dashboard/journal/:postId", "/dashboard/*", "Signed-out Studio recovery"],
  changes: [
    "Shared headers and tab surfaces are aligned; gallery, inventory, diagnostics and booking-review layouts use their available pane width rather than only the screen width.",
    "Product and booking links to missing records now offer an explicit return action without resetting filters. Booking drawers close and release their scroll lock if their record disappears, and can open when a record becomes available.",
    "Wide table regions reveal keyboard-focused controls after native scrolling, accounting for left-pinned cells without intercepting input or calendar arrow keys.",
    "Journal selections are pruned when the visible saved records change. The newest automatic draft handoff is ordered by its actual update timestamp.",
    "Correspondence is ordered newest-first and search ignores surrounding whitespace. Connection guidance is secondary, while offline, loading and failure notices remain visible.",
    "Analytics recovers to a clearly announced local source when a selected imported snapshot is no longer saved.",
    "Catalog visibility changes distinguish browser previews from public releases. Booking cancellation language retains dispatched-goods protection and separates returns, refunds and client notification.",
    "Long quote inspectors remain in document flow. Booking review uses the owner heading role, a pane-aware summary and reachable controls in short viewports.",
  ],
  browserVerification: [
    "Visit every listed workspace at broad desktop, laptop, 320px width and 200% zoom. Check document overflow, pane stacking, readable tables and reachable primary actions.",
    "Use only the keyboard: skip link, sidebar, search, tabs, calendar, record details, Escape and focus return. Tab through horizontally scrolled tables and check pinned-cell boundaries.",
    "Open valid and missing product, booking and quote links directly; switch records, close, and use Back/Forward. Confirm drafts, filter values and scroll locks behave correctly.",
    "Exercise dirty forms, cancelled leave confirmations, reload, Back/Forward, concurrent tabs, offline state and blocked/full storage. Link/unload warnings do not prove that every programmatic or browser-history transition protects a draft.",
    "Reconcile a saved quote, booking and checkout against the same configured prices and charges. Verify stock, custody, payment evidence and 25-mile eligibility independently before confirmation.",
    "Preview product, gallery and journal changes; then verify the separate public-release process on the deployed site. A local save or export is not a successful deployment.",
  ],
  productionLimits: "Inventory, orders and many content tools remain browser-local. Shared stock allocation, payment verification, live mail, deployment and trained-model capability are not established by this review. Keep service access rules enabled and verify configured services separately.",
};

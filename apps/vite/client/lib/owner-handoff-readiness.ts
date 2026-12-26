// Read-only owner handoff checklist: local observations are not provider
// consent, verified ownership, connection health, or release authorization.
// No browser credentials, API requests, account provisioning or payment calls.
export type HandoffProvider = "github" | "google" | "domain" | "paypal";
type LocalInput = { repository: unknown; domain: unknown; firebaseProject: unknown; signedIn: boolean; cloudConfigured: boolean; checkoutLinkSaved: boolean };
const providerRequirements = {
  github: { name: "GitHub", consent: "Approve access only to the selected client-owned repository and deployment workflow.", verification: "Verify repository ownership, scoped installation and exact reviewed build." },
  google: { name: "Google / Firebase", consent: "Approve the client-owned project and studio identity; Gmail and analytics have separate consent.", verification: "Verify project, database, owner role, storage isolation and reviewed access rules." },
  domain: { name: "Domain (GoDaddy or your registrar)", consent: "Approve the selected client-owned domain and only the necessary DNS changes.", verification: "Verify domain ownership, requested DNS records and HTTPS while preserving mail records." },
  paypal: { name: "PayPal", consent: "Approve the client-owned seller account and deposit workflow; no charges until separately qualified.", verification: "Verify merchant identity, sandbox deposit flow, server-side payment confirmation and approved live enablement." },
} as const;
const providers: readonly HandoffProvider[] = ["google", "github", "domain", "paypal"];

function safeRepository(value: unknown): string | null {
  return typeof value === "string" && /^https:\/\/github\.com\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+\/?$/.test(value) && value.length <= 300 ? value : null;
}
function safeDomain(value: unknown): string | null {
  return typeof value === "string" && value.length <= 253 && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(value) ? value : null;
}
function safeProject(value: unknown): string | null {
  return typeof value === "string" && /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(value) ? value : null;
}

export function ownerHandoffReadiness(input: LocalInput) {
  const repository = safeRepository(input.repository);
  const domain = safeDomain(input.domain);
  const firebaseProject = safeProject(input.firebaseProject);
  const localEvidence: Record<HandoffProvider, string> = {
    github: repository ? "Repository address saved · ownership not verified" : "Repository address not saved",
    google: input.signedIn ? "Google session present · owner role not verified here" : input.cloudConfigured ? "Firebase configured · owner sign-in required" : "Firebase not configured",
    domain: domain ? "Domain saved · ownership, DNS and HTTPS not verified" : "Domain not saved",
    paypal: input.checkoutLinkSaved ? "Checkout link saved · PayPal seller not verified" : "No checkout link saved · PayPal seller not verified",
  };
  const rows = providers.map(id => ({
    id, ...providerRequirements[id], localEvidence: localEvidence[id],
    // No trusted server-side receipt/approval source is wired in this app.
    // Never infer these from browser state, a generic payment URL or a login.
    approval: "not-recorded" as const,
    connection: "not-verified" as const,
  }));
  return {
    status: "handoff-blocked" as const,
    requiredProviderCount: 4,
    verifiedProviderCount: 0,
    approvedProviderCount: 0,
    providers: rows,
    localReferences: { repository, domain, firebaseProject },
    productionRelease: "blocked-pending-project-owner-isolation" as const,
    paymentState: "not-enabled" as const,
    previewAvailable: true,
    previewRevisionApproval: "not-recorded" as const,
    requirements: ["Client approves the exact reviewed preview revision and release digest before transfer", "All four explicit client-owner approvals and independently verified connections", "Owner/project/database-scoped persistence and access rules", "Reviewed staging roundtrip and exact deployment approval"],
  };
}

// Current owner queries do not carry authoritative completeness, cache status
// or project-scoped record provenance to rental-store. A missing row in those
// snapshots is not evidence of deletion. Keep the local baseline intact.
export type RentalSnapshotIssue = "query-limit" | "unverified-omission";
export type RentalSnapshotArea = "inventory" | "inventory holds" | "orders";
export type RentalSnapshotDecision =
  | { adopt: true }
  | { adopt: false; reason: RentalSnapshotIssue };

export function decideRentalSnapshotAdoption<T extends { id: string }>(
  snapshotCount: number,
  queryLimit: number,
  local: readonly T[],
  proposed: readonly T[],
): RentalSnapshotDecision {
  // Reaching the limit cannot establish whether there are more records. This
  // is conservative even when the collection happens to be exactly full.
  if (snapshotCount >= queryLimit) return { adopt: false, reason: "query-limit" };
  const proposedIds = new Set(proposed.map(item => item.id));
  if (local.some(item => !proposedIds.has(item.id))) {
    return { adopt: false, reason: "unverified-omission" };
  }
  return { adopt: true };
}

export function rentalSnapshotNotice(area: "inventory" | "inventory holds" | "orders", reason: "query-limit" | "unverified-omission"): string {
  return reason === "query-limit"
    ? `Cloud ${area} reached its current query limit. Local records were retained; availability is unconfirmed until completeness is reviewed.`
    : `Cloud ${area} omitted local records. Local records were retained because deletion could not be confirmed; availability is unconfirmed.`;
}

import type { EventPlan } from "./quote";
import { isGuestCount } from "./public-validation";

export const planningSeats = (plan: EventPlan) => plan.seatsPerTable ?? "8";

export function estimateDiningTables(guests: string, seats: string) {
  return isGuestCount(guests, 10000) && isGuestCount(seats, 100)
    ? Math.ceil(Number(guests) / Number(seats))
    : null;
}

// Recalculate against the current persisted plan, not the render's potentially stale snapshot.
export function applyTableEstimate(plan: EventPlan): EventPlan {
  const seats = planningSeats(plan);
  const count = estimateDiningTables(plan.guests, seats);
  if (!count) return plan;
  return { ...plan, seatsPerTable: seats, tables: String(count), tableEstimateBasis: { guests: plan.guests, seats } };
}

export function setManualTableCount(plan: EventPlan, tables: string): EventPlan {
  return { ...plan, tables, tableEstimateBasis: undefined };
}

// Old untagged/manual counts are not silently discarded. Only an estimate
// with known calculator inputs may be invalidated automatically.
export function validateAppliedTableEstimate(plan: EventPlan): EventPlan {
  const basis = plan.tableEstimateBasis;
  if (!basis) return plan;
  const count = estimateDiningTables(plan.guests, planningSeats(plan));
  if (count && basis.guests === plan.guests && basis.seats === planningSeats(plan) && plan.tables === String(count)) return plan;
  return { ...plan, tables: "", tableEstimateBasis: undefined };
}

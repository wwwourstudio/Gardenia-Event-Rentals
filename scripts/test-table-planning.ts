import assert from "node:assert/strict";
import test from "node:test";
import { applyTableEstimate, estimateDiningTables, planningSeats, setManualTableCount, validateAppliedTableEstimate } from "../apps/vite/client/lib/table-planning";
import type { EventPlan } from "../apps/vite/client/lib/quote";

const fixture: EventPlan = {
  clientName: "", email: "", eventName: "", eventType: "Wedding", guests: "151", tables: "",
  style: "Romantic & timeless", setting: "Indoor", focus: [], budget: "", fulfillment: "delivery", notes: "",
};
const applied = applyTableEstimate({ ...fixture, seatsPerTable: "10" });

test("shared input and accepted result survive serialized route reload", () => {
  assert.equal(planningSeats(fixture), "8");
  const restored = validateAppliedTableEstimate(JSON.parse(JSON.stringify(applied)));
  assert.equal(planningSeats(restored), "10");
  assert.equal(estimateDiningTables(restored.guests, planningSeats(restored)), 16);
  assert.equal(restored.tables, "16");
});
test("guest edit, empty guests, invalid guests, and seating changes revoke the old estimate", () => {
  for (const patch of [{ guests: "150" }, { guests: "" }, { guests: "1.5" }, { seatsPerTable: "8" }, { seatsPerTable: "" }]) {
    const plan = validateAppliedTableEstimate({ ...applied, ...patch });
    assert.equal(plan.tables, "");
    assert.equal(plan.tableEstimateBasis, undefined);
    assert.equal(plan.guests, "guests" in patch ? patch.guests : "151");
  }
});
test("new application uses current persisted guest and seating values", () => {
  const updated = validateAppliedTableEstimate({ ...applied, guests: "120", seatsPerTable: "6" });
  assert.equal(applyTableEstimate(updated).tables, "20");
  const invalid = { ...updated, guests: "" };
  assert.equal(applyTableEstimate(invalid), invalid);
});
test("unrelated edits preserve accepted estimate; explicit manual and legacy counts are retained", () => {
  assert.equal(validateAppliedTableEstimate({ ...applied, setting: "Outdoor" }).tables, "16");
  const manual = setManualTableCount(applied, "12");
  assert.equal(validateAppliedTableEstimate({ ...manual, guests: "150", seatsPerTable: "6" }).tables, "12");
  assert.equal(validateAppliedTableEstimate({ ...fixture, tables: "9", guests: "" }).tables, "9");
});
test("custom seating and numeric bounds are shared and accepted consistently", () => {
  const custom = applyTableEstimate({ ...fixture, seatsPerTable: "11" });
  assert.equal(custom.tables, "14");
  assert.equal(planningSeats(custom), "11");
  for (const seats of ["", "0", "101", "1.5", "-1", "Infinity"]) assert.equal(estimateDiningTables("151", seats), null);
  for (const guests of ["", "0", "10001", "1.5"]) assert.equal(estimateDiningTables(guests, "10"), null);
  assert.equal(estimateDiningTables("10000", "100"), 100);
});

import test from "node:test";
import assert from "node:assert/strict";
import { decideRentalSnapshotAdoption, rentalSnapshotNotice } from "../apps/vite/client/lib/rental-snapshot-policy.ts";
const item = (id, name = id) => ({ id, name });
test("refuses limit-sized or larger snapshot even when no omission is visible", () => {
  for (const count of [100, 101]) {
    assert.deepEqual(decideRentalSnapshotAdoption(count, 100, [], [item("new")]), { adopt: false, reason: "query-limit" });
  }
});
test("does not interpret a loaded empty snapshot as proof of local deletion", () => {
  assert.deepEqual(decideRentalSnapshotAdoption(0, 200, [item("a")], []), { adopt: false, reason: "unverified-omission" });
});
test("does not replace a local baseline with a partial unproven snapshot", () => {
  const local = [item("a"), item("b")], proposed = [item("a", "changed"), item("c")];
  assert.deepEqual(decideRentalSnapshotAdoption(2, 200, local, proposed), { adopt: false, reason: "unverified-omission" });
  assert.deepEqual(local, [item("a"), item("b")]);
});
test("allows pending local rows preserved by the existing merge", () => {
  assert.deepEqual(decideRentalSnapshotAdoption(1, 200, [item("a"), item("pending")], [item("a"), item("pending")]), { adopt: true });
});
test("allows non-destructive edits, additions, reorder and empty baseline", () => {
  assert.deepEqual(decideRentalSnapshotAdoption(3, 200, [item("a"), item("b")], [item("b"), item("a", "changed"), item("c")]), { adopt: true });
  assert.deepEqual(decideRentalSnapshotAdoption(0, 100, [], []), { adopt: true });
});
test("existing notice reports uncertainty without claiming a verified deletion", () => {
  assert.match(rentalSnapshotNotice("orders", "query-limit"), /availability is unconfirmed/);
  assert.match(rentalSnapshotNotice("inventory", "unverified-omission"), /deletion could not be confirmed/);
});

test("all three current collection limits refuse partial replacement; pending local records stay intact", () => {
  for (const [area, limit] of [["inventory", 200], ["inventory holds", 200], ["orders", 100]]) {
    const local = [item("pending"), item("unseen")];
    const partial = [item("pending"), item("incoming")];
    assert.deepEqual(decideRentalSnapshotAdoption(limit, limit, local, partial), { adopt: false, reason: "query-limit" });
    assert.deepEqual(decideRentalSnapshotAdoption(limit - 1, limit, local, partial), { adopt: false, reason: "unverified-omission" });
    assert.deepEqual(local, [item("pending"), item("unseen")]);
    assert.match(rentalSnapshotNotice(area, "query-limit"), /availability is unconfirmed/);
  }
});

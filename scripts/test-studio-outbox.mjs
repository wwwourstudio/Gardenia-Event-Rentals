// Run from the repository root with Node 22+:
// node --experimental-strip-types --test scripts/test-studio-outbox.mjs
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  acknowledgeOutboxEntries,
  captureSupersededOutboxEntries,
  enqueueOutboxEntries,
  outboxEntryKey,
  readOutbox,
} from "../apps/vite/client/lib/studio-outbox.ts";

const storage = new Map();
let failWrites = false;
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => {
      if (failWrites) throw new Error("Mock storage full");
      storage.set(key, value);
    },
    removeItem: key => {
      if (failWrites) throw new Error("Mock storage full");
      storage.delete(key);
    },
  },
});
beforeEach(() => { storage.clear(); failWrites = false; });

function item(ownerId, version, payload, id = "piece") {
  return {
    key: outboxEntryKey("products", id), ownerId, area: "products", id,
    updatedAt: new Date(version).toISOString(), op: "set", payload: { quantity: payload },
  };
}

test("late acknowledgement cannot remove a newer queued revision", () => {
  const first = item("owner-a", 100, 1), next = item("owner-a", 200, 2);
  enqueueOutboxEntries([first]);
  const committed = readOutbox();
  enqueueOutboxEntries([next]);
  assert.deepEqual(acknowledgeOutboxEntries(committed), [next]);
  assert.deepEqual(acknowledgeOutboxEntries([next]), []);
});

test("same timestamp with different content is not the acknowledged revision", () => {
  const first = item("owner-a", 100, 1), next = item("owner-a", 100, 2);
  enqueueOutboxEntries([first]);
  const committed = readOutbox();
  enqueueOutboxEntries([next]);
  assert.deepEqual(acknowledgeOutboxEntries(committed), [next]);
});

test("same product identifier in another owner is retained", () => {
  const a = item("owner-a", 100, 1), b = item("owner-b", 100, 1);
  enqueueOutboxEntries([a, b]);
  assert.equal(readOutbox().length, 2);
  assert.deepEqual(acknowledgeOutboxEntries([a]), [b]);
});

test("older transport failure does not replace the newer queued revision", () => {
  const previous = item("owner-a", 100, 1), latest = item("owner-a", 200, 2);
  enqueueOutboxEntries([latest]);
  assert.deepEqual(enqueueOutboxEntries([previous]), [latest]);
});

test("direct commit captures only versions older than or identical to that write", () => {
  const a = item("owner-a", 100, 1), b = item("owner-a", 200, 2), c = item("owner-a", 300, 3);
  const otherOwner = item("owner-b", 100, 1);
  enqueueOutboxEntries([a, otherOwner]);
  const captured = captureSupersededOutboxEntries([b]);
  assert.deepEqual(captured, [a]);
  enqueueOutboxEntries([c]);
  assert.deepEqual(acknowledgeOutboxEntries([...captured, b]), [c, otherOwner]);
});

test("direct commit can remove an observed superseded version", () => {
  const a = item("owner-a", 100, 1), b = item("owner-a", 200, 2);
  enqueueOutboxEntries([a]);
  const captured = captureSupersededOutboxEntries([b]);
  assert.deepEqual(acknowledgeOutboxEntries([...captured, b]), []);
});

test("pending records are never truncated to the previous 250-entry cap", () => {
  const records = Array.from({ length: 251 }, (_, index) => item("owner-a", index, index, "piece-" + index));
  enqueueOutboxEntries(records);
  assert.equal(readOutbox().length, 251);
  assert.ok(readOutbox().some(record => record.id === "piece-0"));
});

test("storage quota failure does not silently acknowledge or replace queued changes", () => {
  const previous = item("owner-a", 100, 1), next = item("owner-a", 200, 2);
  enqueueOutboxEntries([previous]);
  failWrites = true;
  assert.throws(() => enqueueOutboxEntries([next]), /previous durable queue/);
  assert.throws(() => acknowledgeOutboxEntries([previous]), /previous durable queue/);
  assert.deepEqual(readOutbox(), [previous]);
});

test("a malformed stored queue is retained rather than overwritten", () => {
  storage.set("gardenia-cloud-outbox-v1", '[{"unrecognized":true}]');
  assert.throws(() => enqueueOutboxEntries([item("owner-a", 100, 1)]), /need recovery/);
  assert.equal(storage.get("gardenia-cloud-outbox-v1"), '[{"unrecognized":true}]');
});

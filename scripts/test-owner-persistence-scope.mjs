import test from "node:test";
import assert from "node:assert/strict";
import { createOwnerPersistence } from "../apps/vite/client/lib/owner-persistence-scope.mjs";

const stage = Object.freeze({ verified: true, sessionEpoch: "session_1", deploymentId: "stage", projectId: "demo-gardenia-stage", databaseId: "(default)", ownerUid: "owner_1" });
function fixture() {
  const map = new Map([["gardenia-products-v1", "legacy product"], ["gardenia-cloud-outbox-v1", "pending legacy write"], ["gardenia-studio-clients-v1", "legacy client"]]);
  const reads = [], writes = [];
  const storage = {
    get length() { return map.size; },
    key(index) { return [...map.keys()][index] ?? null; },
    getItem(key) { reads.push(key); return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { writes.push(key); map.set(key, value); },
  };
  let scope = stage;
  return { map, reads, writes, storage, switchTo(value) { scope = value; }, open() { return createOwnerPersistence({ storage, currentScope: () => scope }); } };
}
test("no legacy value is read, written, migrated or removed", () => {
  const f = fixture(), initial = [...f.map], owner = f.open();
  assert.deepEqual(owner.legacyQuarantineStatus(), ["clients","products","outbox"]);
  assert.equal(owner.read("products"), null);
  owner.write("products", "new scoped record");
  assert.equal(owner.read("products"), "new scoped record");
  assert.deepEqual([...f.map].slice(0, initial.length), initial);
  assert.ok(f.reads.every(key => key.startsWith("gardenia-owner-scope-v1:")));
  assert.ok(f.writes.every(key => key.startsWith("gardenia-owner-scope-v1:")));
});
test("deployment, project, database and owner changes each isolate records", () => {
  const f = fixture(), source = f.open();
  source.write("products", "stage product");
  source.write("outbox", "stage pending");
  for (const difference of [{deploymentId:"production"},{projectId:"demo-gardenia-client"},{databaseId:"owner-db"},{ownerUid:"owner_2"}]) {
    f.switchTo({...stage,...difference});
    const target = f.open();
    assert.equal(target.read("products"), null);
    assert.equal(target.read("outbox"), null);
    assert.throws(() => source.read("products"), /scope changed|handle revoked/);
    assert.throws(() => source.write("outbox", "stale"), /scope changed|handle revoked/);
    target.write("products", "different product");
  }
  f.switchTo(stage);
  const reopened = f.open();
  assert.equal(reopened.read("products"), "stage product");
  assert.equal(reopened.read("outbox"), "stage pending");
});
test("signed-out and unverified contexts fail closed including existing handles", () => {
  const f = fixture(), existing = f.open();
  for (const value of [null, {...stage,verified:false},{...stage,ownerUid:""},{...stage,databaseId:undefined},{...stage,projectId:"wrong/path"},{...stage,deploymentId:"../old"}]) {
    f.switchTo(value);
    assert.throws(() => f.open(), /identity required/);
    assert.throws(() => existing.read("products"), /identity required|handle revoked/);
    assert.throws(() => existing.write("outbox","old"), /identity required|handle revoked/);
    assert.throws(() => existing.legacyQuarantineStatus(), /identity required|handle revoked/);
  }
  assert.equal(f.writes.length,0);
  assert.equal(f.reads.length,0);
});
test("unknown areas and non-string writes cannot select arbitrary keys", () => {
  const f = fixture(), owner = f.open();
  for (const area of ["gardenia-products-v1","__proto__","constructor","../products",null]) {
    assert.throws(()=>owner.read(area), /Unknown owner storage area/);
    assert.throws(()=>owner.write(area,"x"), /Unknown owner storage area/);
  }
  assert.throws(()=>owner.write("products",{}),/Serialize/);
  assert.equal(f.writes.length,0);
});
test("write failures propagate without removing legacy or previous values", () => {
  const f = fixture(), owner = f.open();
  owner.write("outbox","approved pending");
  f.storage.setItem = () => { throw new Error("storage full"); };
  assert.throws(()=>owner.write("outbox","newer pending"),/storage full/);
  assert.equal(owner.read("outbox"),"approved pending");
  assert.equal(f.map.get("gardenia-cloud-outbox-v1"),"pending legacy write");
});
test("each authentication epoch invalidates old handles without abandoning same-owner notes", () => {
  const f = fixture(), old = f.open();
  old.write("outbox","pending");
  f.switchTo({...stage,sessionEpoch:"session_2"});
  assert.throws(()=>old.read("outbox"),/scope changed/);
  assert.equal(f.open().read("outbox"),"pending");
  f.switchTo(stage);
  assert.throws(()=>old.write("outbox","stale"),/handle revoked/);
});

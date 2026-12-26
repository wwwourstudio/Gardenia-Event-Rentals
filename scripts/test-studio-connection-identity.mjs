import test from "node:test";
import assert from "node:assert/strict";
import { sameStudioWebIdentity, studioConnectionIdentity, validStudioWebIdentity } from "../apps/vite/client/lib/studio-connection-identity.ts";
const original = { apiKey:"synthetic-web-key", authDomain:"preview.invalid", projectId:"test-project", appId:"test-app", firestoreDatabaseId:"named-test-db" };
test("exact web identity reuses provisioned app with its database", () => {
  assert.deepEqual(studioConnectionIdentity({...original}, original), {kind:"provisioned",databaseId:"named-test-db"});
});
test("changing each identity field never reuses provisioned app", () => {
  for (const field of ["apiKey","authDomain","projectId","appId"]) {
    const changed = {...original,[field]:original[field]+"-other"};
    assert.equal(sameStudioWebIdentity(changed,original),false);
    const result = studioConnectionIdentity(changed,original);
    assert.equal(result.kind,"custom");
    assert.equal(result.databaseId, field==="projectId" ? undefined : "named-test-db");
    assert.ok(!result.appName.includes(changed.apiKey));
  }
});
test("distinct same-project credentials and apps get distinct app names", () => {
  const a = {...original,apiKey:"new-synthetic-key"};
  const b = {...a,authDomain:"other.invalid"};
  const c = {...a,appId:"other-app"};
  const d = {...a,apiKey:"yet-another-key"};
  const results = [a,b,c,d].map(config=>studioConnectionIdentity(config,original));
  assert.equal(new Set(results.map(result=>result.appName)).size,4);
  assert.equal(studioConnectionIdentity(a,original).appName,results[0].appName);
  assert.equal(sameStudioWebIdentity(a,b),false);
});
test("invalid configurations never produce a usable SDK target", () => {
  for (const config of [null, {}, [], {...original,apiKey:""}, {...original,authDomain:" x "}, {...original,projectId:12},{...original,appId:null}]) {
    assert.equal(validStudioWebIdentity(config),false);
    assert.equal(studioConnectionIdentity(config,original),null);
  }
});

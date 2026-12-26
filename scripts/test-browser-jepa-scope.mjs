import test from "node:test";
import assert from "node:assert/strict";
import { browserJepaScope } from "../apps/vite/client/lib/browser-jepa-scope.ts";
import { mayCheckJepaRuntime } from "../apps/vite/client/lib/explicit-automation.mjs";
const idle = {checkRuntime:false,allowAutomaticTraining:false,useLearned:false};
test("passive pages stay idle even with usable saved weights", () => {
  for (const path of ["/","/gallery","/gallery/example","/rentals","/rentals/example","/journal","/journal/story","/planner","/checkout","/dashboard","/inspiration-other"]) {
    assert.deepEqual(browserJepaScope(path,false,true),idle);
  }
});
test("existing public Compass triggers only a checkpoint check and bounded learned ordering", () => {
  for (const path of ["/","/gallery/example","/journal/story","/rentals/example","/planner"]) {
    assert.deepEqual(browserJepaScope(path,true,true),{checkRuntime:true,allowAutomaticTraining:false,useLearned:true});
    assert.deepEqual(browserJepaScope(path,true,false),idle);
    assert.deepEqual(browserJepaScope(path,false,true),idle);
  }
});
test("dedicated discovery and owner intelligence retain existing training behavior", () => {
  for(const path of ["/inspiration","/compass-tools","/dashboard/intelligence","/inspiration/"]) {
    assert.deepEqual(browserJepaScope(path,false,true),{checkRuntime:true,allowAutomaticTraining:true,useLearned:true});
    assert.deepEqual(browserJepaScope(path,true,false),{checkRuntime:true,allowAutomaticTraining:true,useLearned:false});
  }
  assert.deepEqual(browserJepaScope("/dashboard/orders",true,true),idle);
});

test("fresh dedicated route is idle until an explicit automatic, learned, or manual invitation", () => {
  const scope=browserJepaScope("/inspiration",false,false);
  assert.equal(mayCheckJepaRuntime({route:scope.checkRuntime,automatic:false,enabled:false,manual:false}),false);
  assert.equal(mayCheckJepaRuntime({route:scope.checkRuntime,automatic:true,enabled:false,manual:false}),true);
  assert.equal(mayCheckJepaRuntime({route:scope.checkRuntime,automatic:false,enabled:false,manual:true}),true);
});
test("manual diagnostic invitation checks runtime but never trains or ranks on Connections", () => {
  assert.deepEqual(browserJepaScope("/dashboard/connections",false,false),idle);
  const scope=browserJepaScope("/dashboard/connections",false,false,false,true);
  assert.deepEqual(scope,{checkRuntime:true,allowAutomaticTraining:false,useLearned:false});
  assert.equal(mayCheckJepaRuntime({route:scope.checkRuntime,automatic:false,enabled:false,manual:true}),true);
  assert.deepEqual(browserJepaScope("/checkout",false,false,false,true),idle);
});
test("explicit editorial ranking needs an eligible, invited local checkpoint",()=>{
  assert.deepEqual(browserJepaScope("/dashboard/journal",false,true,false),idle);
  assert.deepEqual(browserJepaScope("/dashboard/journal",false,false,true),idle);
  const scope=browserJepaScope("/dashboard/journal",false,true,true);
  assert.deepEqual(scope,{checkRuntime:true,allowAutomaticTraining:false,useLearned:true});
  assert.equal(mayCheckJepaRuntime({route:scope.checkRuntime,automatic:false,enabled:true,manual:false}),true);
});

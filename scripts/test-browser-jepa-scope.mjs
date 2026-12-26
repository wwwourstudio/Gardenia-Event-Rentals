import test from "node:test";
import assert from "node:assert/strict";
import { browserJepaScope } from "../apps/vite/client/lib/browser-jepa-scope.ts";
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

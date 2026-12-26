import assert from 'node:assert/strict';
import { readJepaAutomatic, readGalleryDraftPaused, mayCheckJepaRuntime, mayDrainGalleryDrafts } from './explicit-automation.mjs';

for (const value of [null, '', 'true', 'false', 'off', 'on', 'garbage']) {
  assert.equal(readJepaAutomatic(() => value), value === 'on');
  assert.equal(readGalleryDraftPaused(() => value), value !== 'false');
}
const blocked = () => { throw new Error('Storage unavailable'); };
assert.equal(readJepaAutomatic(blocked), false);
assert.equal(readGalleryDraftPaused(blocked), true);
for (let i = 0; i < 16; i++) {
  const [route, automatic, enabled, manual] = [1,2,4,8].map(bit => Boolean(i & bit));
  assert.equal(mayCheckJepaRuntime({route,automatic,enabled,manual}), route && (automatic || enabled || manual));
}
for (let i = 0; i < 8; i++) {
  const [route, paused, blocked] = [1,2,4].map(bit => Boolean(i & bit));
  assert.equal(mayDrainGalleryDrafts({route,paused,blocked}), route && !paused && !blocked);
}
let workerStarts = 0, draftWrites = 0;
const queue = [{id:'existing-job', state:'pending'}];
function simulate({autoValue, pauseValue, enabled=false, manual=false}) {
  if (mayCheckJepaRuntime({route:true,automatic:readJepaAutomatic(()=>autoValue),enabled,manual})) workerStarts++;
  if (mayDrainGalleryDrafts({route:true,paused:readGalleryDraftPaused(()=>pauseValue),blocked:false})) { draftWrites++; queue[0].state='complete'; }
}
simulate({autoValue:null,pauseValue:null});
assert.deepEqual({workerStarts,draftWrites,state:queue[0].state},{workerStarts:0,draftWrites:0,state:'pending'});
simulate({autoValue:null,pauseValue:null,manual:true});
assert.deepEqual({workerStarts,draftWrites,state:queue[0].state},{workerStarts:1,draftWrites:0,state:'pending'});
simulate({autoValue:'on',pauseValue:'false'});
assert.deepEqual({workerStarts,draftWrites,state:queue[0].state},{workerStarts:2,draftWrites:1,state:'complete'});
console.log('Explicit automation: 7 storage states, denied storage, 24 gate combinations, fresh and opted-in policy simulations passed.');

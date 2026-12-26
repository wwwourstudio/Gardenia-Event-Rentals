import assert from "node:assert/strict";
import test from "node:test";
import { CACHE_LIMIT, TEXTURE_LIMIT, coverTextureRegion } from "../apps/vite/client/lib/journal-featured-compositor";

test("cover crop preserves native center for square slot and wide photo", () => {
  const crop=coverTextureRegion(600,400,400,400);
  assert(crop);assert(Math.abs(crop.x-1/6)<1e-12);assert.equal(crop.y,0);assert(Math.abs(crop.width-2/3)<1e-12);assert.equal(crop.height,1);
});
test("cover crop honors horizontal and vertical focal bounds without stretching", () => {
  const left=coverTextureRegion(800,400,200,200,0,1);
  const right=coverTextureRegion(800,400,200,200,1,0);
  assert.deepEqual(left,{x:0,y:0,width:.5,height:1});
  assert.deepEqual(right,{x:.5,y:0,width:.5,height:1});
  assert.deepEqual(coverTextureRegion(400,800,200,200,.5,1),{x:0,y:.5,width:1,height:.5});
  assert.deepEqual(coverTextureRegion(400,800,200,200,-2,4),{x:0,y:.5,width:1,height:.5});
});
test("invalid cover geometry rejects and texture bound is fixed",()=>{
  for(const dimensions of [[0,400,100,100],[400,400,-1,1],[400,NaN,100,100],[Infinity,400,100,100]]){
    assert.equal(coverTextureRegion(...dimensions as [number,number,number,number]),null);
  }
  assert.equal(CACHE_LIMIT,4);assert.equal(TEXTURE_LIMIT,768);
});

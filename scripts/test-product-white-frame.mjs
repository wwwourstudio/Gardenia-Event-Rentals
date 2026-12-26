import test from "node:test";
import assert from "node:assert/strict";
import { studioFrameGeometry } from "../apps/vite/client/lib/product-white-frame.ts";
test("both spacing choices keep entire source centered, never enlarged, within 1100px",()=>{
  for(const [w,h] of [[640,480],[480,640],[1100,1100],[1100,7],[1,1],[1100,950]]){
    for(const spacing of ["standard","closer"]){
      const f=studioFrameGeometry(w,h,spacing);
      assert.ok(f.side<=1100 && f.drawWidth<=w && f.drawHeight<=h);
      assert.ok(f.x>=0 && f.y>=0 && f.x+f.drawWidth<=f.side && f.y+f.drawHeight<=f.side);
      assert.ok(Math.abs((f.side-f.drawWidth)/2-f.x)<=0.5);
      assert.ok(Math.abs((f.side-f.drawHeight)/2-f.y)<=0.5);
    }
  }
});
test("closer spacing fits the same original with smaller white margin",()=>{
  const a=studioFrameGeometry(640,480,"standard");
  const b=studioFrameGeometry(640,480,"closer");
  assert.ok(b.side<a.side);assert.equal(a.drawWidth,b.drawWidth);assert.equal(a.drawHeight,b.drawHeight);
});
test("invalid and excessive source dimensions fail closed",()=>{
  for(const [w,h] of [[0,20],[-1,10],[1.5,2],[1,1101],[Infinity,1]]) assert.throws(()=>studioFrameGeometry(w,h));
});

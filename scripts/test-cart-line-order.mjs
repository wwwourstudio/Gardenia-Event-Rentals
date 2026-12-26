import test from "node:test";
import assert from "node:assert/strict";
import { replaceCartQuantity } from "../apps/vite/client/lib/cart-line-order.ts";
const line=(productId,quantity=1)=>({productId,quantity});
const cart=[line("a"),line("b"),line("c")];
test("quantity changes preserve first, middle and last cart position",()=>{
 for(const id of ["a","b","c"]) {
   const next=replaceCartQuantity(cart,id,3);
   assert.deepEqual(next,cart.map(x=>x.productId===id?line(id,3):x));
 }
 assert.deepEqual(cart,[line("a"),line("b"),line("c")]);
});
test("new items append and explicit zero removes only requested ID",()=>{
 assert.deepEqual(replaceCartQuantity(cart,"d",2),[...cart,line("d",2)]);
 assert.deepEqual(replaceCartQuantity(cart,"b",0),[line("a"),line("c")]);
 assert.deepEqual(replaceCartQuantity(cart,"d",0),cart);
});
test("legacy duplicates coalesce at the first existing row without rearranging unrelated items",()=>{
 const legacy=[line("a"),line("b",2),line("c"),line("b",3),line("d")];
 assert.deepEqual(replaceCartQuantity(legacy,"b",6),[line("a"),line("b",6),line("c"),line("d")]);
 assert.deepEqual(replaceCartQuantity(legacy,"b",0),[line("a"),line("c"),line("d")]);
});

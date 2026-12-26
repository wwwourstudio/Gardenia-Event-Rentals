import test from "node:test";
import assert from "node:assert/strict";
import { ownerHandoffReadiness } from "../apps/vite/client/lib/owner-handoff-readiness.ts";
const blank={repository:"",domain:"",firebaseProject:null,signedIn:false,cloudConfigured:false,checkoutLinkSaved:false};
test("four owner connections required, with preview usable before handoff",()=>{
 const r=ownerHandoffReadiness(blank);assert.deepEqual(r.providers.map(p=>p.id),["google","github","domain","paypal"]);
 assert.equal(r.requiredProviderCount,4);assert.equal(r.approvedProviderCount,0);assert.equal(r.verifiedProviderCount,0);
 assert.equal(r.status,"handoff-blocked");assert.equal(r.previewAvailable,true);assert.equal(r.previewRevisionApproval,"not-recorded");assert.equal(r.paymentState,"not-enabled");
 assert.ok(r.providers.every(p=>p.approval==="not-recorded"&&p.connection==="not-verified"&&p.consent&&p.verification));
});
test("saved public references and local Google session never pass ownership or approval",()=>{
 const r=ownerHandoffReadiness({repository:"https://github.com/example-owner/gardenia",domain:"example.com",firebaseProject:"example-project",signedIn:true,cloudConfigured:true,checkoutLinkSaved:true});
 assert.equal(r.localReferences.repository,"https://github.com/example-owner/gardenia");assert.equal(r.localReferences.domain,"example.com");
 assert.equal(r.localReferences.firebaseProject,"example-project");assert.equal(r.verifiedProviderCount,0);assert.equal(r.status,"handoff-blocked");
 assert.match(r.providers[0].localEvidence,/owner role not verified/);assert.match(r.providers[3].localEvidence,/PayPal seller not verified/);
 assert.equal(r.productionRelease,"blocked-pending-project-owner-isolation");
});
test("malformed or credential-bearing references are not exported",()=>{
 for(const patch of [{repository:"https://name:token@github.com/owner/repo",domain:"http://example.com",firebaseProject:"wrong/project"},{repository:"https://github.com/owner/repo?token=secret",domain:"EXAMPLE.COM",firebaseProject:"secret key"}]){
 const r=ownerHandoffReadiness({...blank,...patch});assert.deepEqual(r.localReferences,{repository:null,domain:null,firebaseProject:null});
 }
});
test("local sign-in/config and checkout observations only distinguish setup steps",()=>{
 const configured=ownerHandoffReadiness({...blank,cloudConfigured:true});
 assert.match(configured.providers[0].localEvidence,/owner sign-in required/);
 const linked=ownerHandoffReadiness({...blank,checkoutLinkSaved:true});
 assert.match(linked.providers[3].localEvidence,/Checkout link saved/);assert.equal(linked.paymentState,"not-enabled");
 assert.equal(linked.status,"handoff-blocked");
});

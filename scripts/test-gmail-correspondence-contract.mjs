import test from "node:test";
import assert from "node:assert/strict";
import { inspectCorrespondenceDeployment, correspondenceStatusText, prepareLocalForward, gmailReadScope, gmailSendScope, correspondenceGrantState, correspondenceReviewSnapshot, reviewCorrespondenceDraft, correspondenceRetryDisposition } from "../apps/vite/client/lib/gmail-correspondence-contract.ts";

const preview={firebase:null,correspondence:null};
const candidate={firebase:{projectId:"synthetic-client"},correspondence:{provider:"gmail",deploymentId:"client-preview",projectId:"synthetic-client",apiPath:"/api/studio/correspondence"}};
const profile=inspectCorrespondenceDeployment(candidate);
const owner={deploymentId:"client-preview",projectId:"synthetic-client",ownerUid:"owner-test"};
const binding={...owner,mailboxBindingId:"mb-test",googleSubject:"subject-test",mailboxAddress:"owner@example.invalid",scopes:[gmailReadScope,gmailSendScope],state:"owner-consented"};
const attachment={messageId:"msg-1",attachmentId:"att-1",filename:"test.pdf",mimeType:"application/pdf",byteSize:250,sha256:"a".repeat(64)};
const source={mailboxBindingId:"mb-test",messageId:"msg-1",threadId:"thread-1",rfcMessageId:"<original@example.invalid>",references:["<previous@example.invalid>"],replySubject:"Re: Original",replyAddress:"inquirer@example.invalid",senderAddress:"inquirer@example.invalid",quotedText:"Exact original text\nNo inferred facts.",attachments:[attachment]};
const draft={draftId:"draft-1",revision:"rev-1",purpose:"transactional-reply",mailboxBindingId:"mb-test",sourceMessageId:"msg-1",sourceThreadId:"thread-1",to:"inquirer@example.invalid",subject:"Re: Original",body:"Synthetic owner reply.",quotedText:source.quotedText,attachments:[]};
const approve=(d,b=binding,s=source)=>correspondenceReviewSnapshot(owner,b,s,d);

test("null preview and declared candidate cannot claim connected Gmail; wrong project, arbitrary endpoint, or secrets fail closed",()=>{
  assert.deepEqual(inspectCorrespondenceDeployment(preview),{status:"not-configured"});
  assert.match(correspondenceStatusText(inspectCorrespondenceDeployment(preview)),/not connected/);
  assert.equal(profile.status,"backend-required");
  assert.match(correspondenceStatusText(profile),/not active/);
  for(const mismatch of [
    {...candidate,firebase:null},
    {...candidate,correspondence:{...candidate.correspondence,projectId:"developer"}},
    {...candidate,correspondence:{...candidate.correspondence,apiPath:"https://external.invalid"}},
    {...candidate,correspondence:{...candidate.correspondence,refreshToken:"not-a-real-token"}},
  ]) assert.equal(inspectCorrespondenceDeployment(mismatch).status,"invalid-profile");
});
test("local forward preparation is a draft with blank recipient, exact quoted body and no source mutation",()=>{
  const original={id:"local-1",clientId:"local-client",name:"Recorded contact",email:"source@example.invalid",subject:"A local message",body:"Exact text\nSecond line",date:"2026-01-01T00:00:00Z",folder:"Inbox",status:"Received locally"};
  const clone=JSON.stringify(original);
  const prepared=prepareLocalForward(original,"draft-2","2026-01-02T00:00:00Z");
  assert.equal(prepared.email,"");
  assert.equal(prepared.clientId,"");
  assert.equal(prepared.subject,"Fwd: A local message");
  assert.equal(prepared.body.endsWith(original.body),true);
  assert.match(prepared.body,/not a verified Gmail message/);
  assert.equal(prepared.folder,"Drafts");
  assert.equal(prepared.status,"Draft");
  assert.equal(JSON.stringify(original),clone);
  assert.throws(()=>prepareLocalForward({...original,body:"x".repeat(20000)},"new","2026-01-02T00:00:00Z"),/not truncated/);
});
test("auth binding and exact least-privilege scopes are separate from deployment declarations",()=>{
  assert.equal(correspondenceGrantState(profile,owner,binding),"read-and-send-review");
  assert.equal(correspondenceGrantState(profile,owner,{...binding,scopes:[gmailReadScope]}),"read-only");
  for(const wrong of [{...binding,ownerUid:"developer"},{...binding,projectId:"developer"},{...binding,state:"revoked"},{...binding,scopes:[gmailSendScope]}]) assert.equal(correspondenceGrantState(profile,owner,wrong),"blocked");
  assert.equal(correspondenceGrantState(profile,owner,{...binding,scopes:[gmailReadScope,gmailSendScope,"https://www.googleapis.com/auth/gmail.modify"]}),"review-scopes");
});
test("reply review binds the exact source/thread, verified recipient and exact approval snapshot",()=>{
  const approval=approve(draft);
  const plan=reviewCorrespondenceDraft(profile,owner,binding,source,draft,approval);
  assert.equal(plan.status,"eligible-for-server-review");
  assert.equal(plan.threadMode,"reply-in-existing-thread");
  for(const edit of [
    {to:"another@example.invalid"},{sourceThreadId:"other"},{sourceMessageId:"wrong"},{mailboxBindingId:"other"},
    {subject:"Changed subject"},{body:"Changed body"},{quotedText:"Altered original"},{purpose:"marketing"},
  ]) assert.equal(reviewCorrespondenceDraft(profile,owner,binding,source,{...draft,...edit},approval).status,"blocked");
  assert.equal(reviewCorrespondenceDraft(profile,owner,binding,source,draft,null).status,"blocked");
});
test("forward must use chosen recipient, exact quoted original and individually selected attachment metadata; new thread mode",()=>{
  const forward={...draft,purpose:"transactional-forward",to:"chosen@example.invalid",subject:"Fwd: Original",body:"",attachments:[attachment]};
  const plan=reviewCorrespondenceDraft(profile,owner,binding,source,forward,approve(forward));
  assert.equal(plan.status,"eligible-for-server-review");
  assert.equal(plan.threadMode,"forward-as-new-message");
  for(const altered of [{...attachment,sha256:"b".repeat(64)},{...attachment,byteSize:251},{...attachment,messageId:"different"},{...attachment,filename:"new.pdf"}]) {
    const other={...forward,attachments:[altered]};
    assert.equal(reviewCorrespondenceDraft(profile,owner,binding,source,other,approve(other)).status,"blocked");
  }
  const duplicate={...forward,attachments:[attachment,attachment]};
  assert.equal(reviewCorrespondenceDraft(profile,owner,binding,source,duplicate,approve(duplicate)).status,"blocked");
  assert.equal(reviewCorrespondenceDraft(profile,owner,binding,source,{...forward,to:"changed@example.invalid"},approve(forward)).status,"blocked");
});
test("same idempotency reservation returns existing verified sent result or reconciliation; ambiguous acceptance never blindly retries",()=>{
  const key="synthetic-operation",fingerprint="synthetic-fingerprint";
  const ledger={operationKey:key,approvalFingerprint:fingerprint};
  assert.equal(correspondenceRetryDisposition(key,fingerprint,null),"prepare-new-server-review");
  for(const state of ["reserved","in-flight","acceptance-unknown"]) assert.equal(correspondenceRetryDisposition(key,fingerprint,{...ledger,state}),"reconcile");
  assert.equal(correspondenceRetryDisposition(key,fingerprint,{...ledger,state:"sent-confirmed",providerMessageId:"msg",providerThreadId:"thr"}),"reconcile");
  assert.equal(correspondenceRetryDisposition(key,fingerprint,{...ledger,state:"sent-confirmed",providerMessageId:"msg",providerThreadId:"thr",sentLabelVerified:true}),"already-sent");
  assert.equal(correspondenceRetryDisposition(key,fingerprint,{...ledger,state:"rejected-before-provider"}),"reapproval-required");
  assert.equal(correspondenceRetryDisposition(key,"different",{...ledger,state:"in-flight"}),"conflict");
});

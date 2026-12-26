// Draft-only correspondence contract. No SDK, HTTP calls, credential access,
// storage writes or sending implementation. Backend must independently verify
// owner identity and OAuth grant; synthetic objects are not authorization.
import type { StudioMessage } from "./studio-data";

export const gmailReadScope = "https://www.googleapis.com/auth/gmail.readonly";
export const gmailSendScope = "https://www.googleapis.com/auth/gmail.send";
export const correspondencePath = "/api/studio/correspondence";

export type CorrespondenceProfile =
  | { status: "not-configured" }
  | { status: "invalid-profile" }
  | { status: "backend-required"; deploymentId: string; projectId: string; apiPath: typeof correspondencePath };

// The deployment descriptor is public, not a credential or evidence that a
// backend exists. It cannot redirect a developer preview to an owner mailbox.
export function inspectCorrespondenceDeployment(manifest: unknown): CorrespondenceProfile {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return { status: "invalid-profile" };
  const value = manifest as Record<string, unknown>;
  if (value.correspondence === null || value.correspondence === undefined) return { status: "not-configured" };
  if (!value.correspondence || typeof value.correspondence !== "object" || Array.isArray(value.correspondence) || !value.firebase || typeof value.firebase !== "object") return { status: "invalid-profile" };
  const config = value.correspondence as Record<string, unknown>, firebase = value.firebase as Record<string, unknown>;
  if (Object.keys(config).some(key => !["provider","deploymentId","projectId","apiPath"].includes(key)) ||
    config.provider !== "gmail" || config.apiPath !== correspondencePath ||
    typeof config.deploymentId !== "string" || !/^[A-Za-z0-9_-]{1,80}$/.test(config.deploymentId) ||
    typeof config.projectId !== "string" || !config.projectId.trim() || config.projectId !== firebase.projectId) return { status: "invalid-profile" };
  return { status: "backend-required", deploymentId: config.deploymentId, projectId: config.projectId, apiPath: correspondencePath };
}

export function correspondenceStatusText(profile: CorrespondenceProfile): string {
  return profile.status === "invalid-profile"
    ? "Owner Gmail configuration needs review. Direct inbox and send access remain disabled."
    : profile.status === "backend-required"
      ? "Owner Gmail connection requires a verified server and owner OAuth consent. Direct access is not active."
      : "Owner Gmail is not connected. Direct inbox and send access require a qualified server and the owner’s own OAuth consent.";
}

// A local workspace record has no Gmail headers, verified mailbox identity or
// attachments. Forward preparation copies exact recorded text, not an inferred
// email or recipient; nothing is sent or saved by this helper.
export function prepareLocalForward(source: StudioMessage, nextId: string, now: string): StudioMessage {
  if (source.folder === "Drafts" || !source.id || !nextId || !Number.isFinite(Date.parse(now))) throw new Error("Choose a saved correspondence record to prepare a forward.");
  if ([source.subject,source.body,source.name,source.email,source.date].some(value => typeof value !== "string")) throw new Error("This local record needs review before forwarding.");
  const subject = /^(?:fwd|fw):/i.test(source.subject) ? source.subject : `Fwd: ${source.subject || "Untitled message"}`;
  const body = `\n\n— Original workspace record (not a verified Gmail message) —\nRecorded contact: ${source.name || ""} ${source.email || ""}\nRecorded date: ${source.date}\nSubject: ${source.subject}\n\n${source.body}`;
  if (subject.length > 200 || /[\r\n]/.test(subject) || body.length > 20000) throw new Error("This recorded message exceeds the existing forward draft limits. Its text was not truncated; use your email app to review the complete original.");
  return {id:nextId,clientId:"",name:"",email:"",subject,body,date:now,folder:"Drafts",status:"Draft"};
}

// Future server-only projection. The server obtains these values from the
// authenticated Firebase owner and OAuth account verified during handoff. Never
// copy tokens, credential secrets or mailbox contents into global studio cache.
export type OwnerMailboxBinding = {
  deploymentId: string; projectId: string; ownerUid: string;
  mailboxBindingId: string; googleSubject: string; mailboxAddress: string;
  scopes: readonly string[]; state: "owner-consented" | "revoked";
};
export type AuthenticatedOwner = { deploymentId: string; projectId: string; ownerUid: string };
export type GmailAttachmentReference = {
  messageId: string; attachmentId: string; filename: string; mimeType: string; byteSize: number; sha256: string;
};
// Read projections remain distinct from local StudioMessage and are never
// stored in its shared browser key. Provider IDs, labels and history cursors
// are authoritative server observations, not guessed mailbox state.
export type GmailMessageProjection = { mailboxBindingId: string; messageId: string; threadId: string; historyId: string; labelIds: readonly string[]; subject: string; from: string; receivedAt: string; plainText: string; attachmentCount: number };
export type GmailThreadProjection = { mailboxBindingId: string; threadId: string; historyId: string; messages: readonly GmailMessageProjection[] };
// Authoritative source fetched from the owner's OAuth mailbox by the server.
export type SourceGmailMessage = {
  mailboxBindingId: string; messageId: string; threadId: string;
  rfcMessageId: string; references: readonly string[]; replySubject: string;
  replyAddress: string; senderAddress: string; quotedText: string;
  attachments: readonly GmailAttachmentReference[];
};
export type ReviewedCorrespondenceDraft = {
  draftId: string; revision: string;
  purpose: "transactional-reply" | "transactional-forward" | "marketing";
  mailboxBindingId: string; sourceMessageId: string; sourceThreadId: string;
  to: string; subject: string; body: string; quotedText: string;
  attachments: readonly GmailAttachmentReference[];
};
const email = (value: string) => typeof value === "string" && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value) && value.length <= 254 && !/[\r\n,;]/.test(value);
const sameAddress = (a: string,b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const validId = (value: string) => typeof value === "string" && /^[A-Za-z0-9_.:-]{1,180}$/.test(value);
const validRfcId = (value: string) => typeof value === "string" && /^<[^\s<>\r\n]+@[^\s<>\r\n]+>$/.test(value) && value.length <= 998;
const attachmentIdentity = (item: GmailAttachmentReference) => JSON.stringify([item.messageId,item.attachmentId,item.filename,item.mimeType,item.byteSize,item.sha256]);

export function correspondenceGrantState(profile: CorrespondenceProfile, owner: AuthenticatedOwner, binding: OwnerMailboxBinding | null) {
  if (profile.status !== "backend-required" || !binding || binding.state !== "owner-consented" ||
    !owner.ownerUid || owner.ownerUid !== binding.ownerUid ||
    owner.deploymentId !== profile.deploymentId || owner.deploymentId !== binding.deploymentId ||
    owner.projectId !== profile.projectId || owner.projectId !== binding.projectId ||
    !binding.googleSubject || !validId(binding.mailboxBindingId) || !email(binding.mailboxAddress)) return "blocked" as const;
  const scopes = new Set(binding.scopes);
  // Least-privilege phase one. Broader grants (including Gmail modify/compose
  // or full mailbox scope) must be separately justified before use.
  const allowedGmail = new Set<string>([gmailReadScope,gmailSendScope]);
  if ([...scopes].some(scope => (scope.startsWith("https://www.googleapis.com/auth/gmail") && !allowedGmail.has(scope)) || scope === "https://mail.google.com/")) return "review-scopes" as const;
  if (!scopes.has(gmailReadScope)) return "blocked" as const;
  return scopes.has(gmailSendScope) ? "read-and-send-review" as const : "read-only" as const;
}

// Canonical exact preview snapshot; a future backend should hash this with
// SHA-256, attach it to an expiring, one-time owner approval nonce, and compare
// again inside the send transaction. This is not a cryptographic grant.
export function correspondenceReviewSnapshot(owner: AuthenticatedOwner, binding: OwnerMailboxBinding, source: SourceGmailMessage, draft: ReviewedCorrespondenceDraft): string {
  return JSON.stringify({
    owner:[owner.deploymentId,owner.projectId,owner.ownerUid],
    mailbox:[binding.mailboxBindingId,binding.googleSubject,binding.mailboxAddress],
    draft:[draft.draftId,draft.revision,draft.purpose,draft.mailboxBindingId,draft.sourceMessageId,draft.sourceThreadId,draft.to,draft.subject,draft.body,draft.quotedText],
    source:[source.messageId,source.threadId,source.rfcMessageId,source.references,source.replySubject,source.replyAddress,source.senderAddress],
    attachments:draft.attachments.map(attachmentIdentity),
  });
}

// Pure contract review only, not a send request. Source fields must come from
// the same server-authenticated mailbox; do not construct headers from an
// untrusted browser message or infer a thread from the subject.
export function reviewCorrespondenceDraft(profile: CorrespondenceProfile, owner: AuthenticatedOwner, binding: OwnerMailboxBinding | null, source: SourceGmailMessage, draft: ReviewedCorrespondenceDraft, approvedSnapshot: string | null) {
  const blocked = (reason: string) => ({ status:"blocked" as const, reason });
  if (!binding || correspondenceGrantState(profile,owner,binding) !== "read-and-send-review") return blocked("Owner mailbox and least-privilege read/send grant are not qualified.");
  if (source.mailboxBindingId !== binding.mailboxBindingId || draft.mailboxBindingId !== binding.mailboxBindingId ||
    source.messageId !== draft.sourceMessageId || source.threadId !== draft.sourceThreadId ||
    !validId(source.messageId) || !validId(source.threadId) || !validId(draft.draftId) || !validId(draft.revision)) return blocked("Mailbox, source message or thread identity does not match.");
  if (draft.purpose === "marketing") return blocked("Marketing consent and suppression are separate; correspondence review never authorizes bulk or promotional mail.");
  if (draft.purpose !== "transactional-reply" && draft.purpose !== "transactional-forward") return blocked("This message purpose is not supported.");
  if (!email(draft.to) || !draft.subject.trim() || draft.subject.length > 200 || /[\r\n]/.test(draft.subject) ||
    (!draft.body.trim() && (draft.purpose === "transactional-reply" || !source.quotedText.trim())) || draft.body.length > 20000 || draft.quotedText !== source.quotedText) return blocked("Review the exact recipient, subject, body and quoted text. Missing or changed text cannot be inferred.");
  if (!validRfcId(source.rfcMessageId) || source.references.some(value=>!validRfcId(value))) return blocked("Verified original message identifiers are required.");
  if (draft.purpose === "transactional-reply" && (!email(source.replyAddress) || !sameAddress(draft.to,source.replyAddress) || draft.subject !== source.replySubject)) return blocked("A reply must use the verified reply address and thread-compatible subject.");
  if (draft.purpose === "transactional-reply" && draft.attachments.length) return blocked("This phase reviews attachments only when explicitly forwarding the original message.");
  if (draft.attachments.length > 20 || new Set(draft.attachments.map(item=>item.attachmentId)).size !== draft.attachments.length ||
    draft.attachments.some(item=>item.messageId !== source.messageId || !validId(item.attachmentId) || !item.filename.trim() || /[\r\n]/.test(item.filename) ||
      !/^[A-Za-z0-9!#$&^_.+-]+\/[A-Za-z0-9!#$&^_.+-]+$/.test(item.mimeType) || !Number.isSafeInteger(item.byteSize) || item.byteSize < 0 || !/^[a-f0-9]{64}$/.test(item.sha256) ||
      !source.attachments.some(original=>attachmentIdentity(original)===attachmentIdentity(item)))) return blocked("Attachments must be individually selected from the verified original and match their exact metadata and digest.");
  const snapshot = correspondenceReviewSnapshot(owner,binding,source,draft);
  if (approvedSnapshot !== snapshot) return blocked("Explicit owner approval of this exact mailbox, recipient, quote and attachment snapshot is required.");
  // Forward starts a new outgoing conversation; original IDs are retained for
  // provenance only. Reply binds the Gmail thread and parent RFC message.
  return {status:"eligible-for-server-review" as const, snapshot,
    operationKey: JSON.stringify([owner.deploymentId,owner.projectId,owner.ownerUid,binding.mailboxBindingId,draft.draftId,draft.revision]),
    threadMode: draft.purpose === "transactional-reply" ? "reply-in-existing-thread" as const : "forward-as-new-message" as const};
}

export type CorrespondenceLedgerState = {
  operationKey:string; approvalFingerprint:string;
  state:"reserved"|"in-flight"|"acceptance-unknown"|"sent-confirmed"|"rejected-before-provider";
  providerMessageId?:string; providerThreadId?:string; sentLabelVerified?:boolean;
};

// Backend transaction must reserve a unique operation key before the provider
// call. Gmail send has no documented idempotency parameter. Never retry an
// ambiguous or in-flight operation as if it were a fresh send.
export function correspondenceRetryDisposition(key: string, fingerprint: string, previous: CorrespondenceLedgerState | null) {
  if (!key || !fingerprint) return "blocked" as const;
  if (!previous) return "prepare-new-server-review" as const;
  if (previous.operationKey !== key || previous.approvalFingerprint !== fingerprint) return "conflict" as const;
  if (previous.state === "sent-confirmed") return previous.providerMessageId && previous.providerThreadId && previous.sentLabelVerified === true ? "already-sent" as const : "reconcile" as const;
  if (previous.state === "rejected-before-provider") return "reapproval-required" as const;
  return "reconcile" as const;
}

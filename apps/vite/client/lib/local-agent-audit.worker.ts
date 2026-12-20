import { auditLocalSources, type LocalAuditInput, type LocalAuditReport } from "./local-agent-audit";
import type { LocalTaskReply } from "./use-local-task";

const channel = globalThis as unknown as { onmessage: ((event: MessageEvent<LocalAuditInput>) => void) | null; postMessage: (value: LocalTaskReply<LocalAuditReport>) => void };
channel.onmessage = event => {
  try { channel.postMessage({ result: auditLocalSources(event.data) }); }
  catch (failure) { channel.postMessage({ error: failure instanceof Error ? failure.message : "Local checks failed. Source records are unchanged." }); }
};

import { useEffect, useRef, useState } from "react";

export type LocalTaskState = "idle" | "running" | "completed" | "failed" | "cancelled";
export type LocalTaskReply<T> = { result: T; error?: never } | { result?: never; error: string };

// One bounded, read-only task at a time. Both transports run the same pure function.
// A revision is captured at dispatch, so a late reply cannot bless changed sources.
export function useLocalTask<Input, Result>(createWorker: () => Worker, fallback: (input: Input) => Result, revision: string) {
  const [state, setState] = useState<LocalTaskState>("idle");
  const [result, setResult] = useState<{ value: Result; revision: string; at: string; duration: number; transport: "worker" | "browser" } | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const currentRevision = useRef(revision);
  currentRevision.current = revision;
  const active = useRef<{ id: symbol; worker: Worker | null; timer: number; deferred: number; revision: string } | null>(null);
  const dispose = () => {
    const task = active.current;
    if (!task) return;
    active.current = null;
    task.worker?.terminate();
    window.clearTimeout(task.timer); window.clearTimeout(task.deferred);
  };
  const cancel = (message = "Run stopped. No source records were changed.") => {
    if (!active.current) return;
    dispose(); setState("cancelled"); setError(""); setNotice(message);
  };
  useEffect(() => {
    if (active.current && active.current.revision !== revision) cancel("Sources changed during the run. Run again against the latest records.");
  }, [revision]);
  useEffect(() => () => dispose(), []);

  const run = (input: Input) => {
    if (active.current) return;
    const task = { id: Symbol(), worker: null as Worker | null, timer: 0, deferred: 0, revision };
    const started = performance.now();
    active.current = task;
    setState("running"); setResult(null); setError(""); setNotice("");
    const fail = (message: string) => {
      if (active.current !== task) return;
      dispose(); setState("failed"); setError(message);
    };
    const finish = (value: Result, transport: "worker" | "browser") => {
      if (active.current !== task) return;
      if (currentRevision.current !== task.revision) { cancel("Sources changed. The outdated result was discarded; run again."); return; }
      dispose();
      setResult({ value, revision: task.revision, at: new Date().toISOString(), duration: Math.round(performance.now() - started), transport });
      setState("completed"); setNotice(transport === "worker" ? "Completed in a local background worker. No network calls or source changes." : "Completed with local browser fallback because a background worker was unavailable. No network calls or source changes.");
    };
    const runFallback = () => {
      if (active.current !== task) return;
      task.worker?.terminate(); task.worker = null;
      task.deferred = window.setTimeout(() => {
        if (active.current !== task) return;
        try { finish(fallback(input), "browser"); }
        catch (failure) { fail(failure instanceof Error ? failure.message : "Local preparation failed. Your records are unchanged."); }
      }, 0);
    };
    task.timer = window.setTimeout(() => fail("The local task exceeded 15 seconds and was stopped. Reduce the input or retry; no records were changed."), 15000);
    try {
      task.worker = createWorker();
      task.worker.onmessage = (event: MessageEvent<LocalTaskReply<Result>>) => {
        if (active.current !== task) return;
        if (event.data && "result" in event.data && event.data.result !== undefined) finish(event.data.result, "worker");
        else fail(event.data?.error || "The local helper returned an unreadable result. Retry the run.");
      };
      task.worker.onerror = event => { event.preventDefault(); runFallback(); };
      task.worker.onmessageerror = () => fail("The local helper result could not be read. Retry the run.");
      task.worker.postMessage(input);
    } catch { runFallback(); }
  };
  return { state, busy: state === "running", result, stale: !!result && result.revision !== revision, error, notice, run, cancel };
}

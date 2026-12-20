import { prepareEditorial, type PreparationInput, type PreparedStory } from "./editorial-preparation";
import type { LocalTaskReply } from "./use-local-task";

const channel = globalThis as unknown as { onmessage: ((event: MessageEvent<PreparationInput>) => void) | null; postMessage: (value: LocalTaskReply<PreparedStory[]>) => void };
channel.onmessage = event => {
  try { channel.postMessage({ result: prepareEditorial(event.data) }); }
  catch (failure) { channel.postMessage({ error: failure instanceof Error ? failure.message : "The preparation helpers could not finish. Your journal has not been changed." }); }
};

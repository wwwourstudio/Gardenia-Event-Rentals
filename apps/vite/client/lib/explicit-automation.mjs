// Read only explicit persisted preferences. Unknown, absent, or blocked storage fails closed.
export function readJepaAutomatic(read) {
  try { return read() === 'on'; } catch { return false; }
}
export function readGalleryDraftPaused(read) {
  try { return read() !== 'false'; } catch { return true; }
}
export function mayCheckJepaRuntime({ route, automatic, enabled, manual }) {
  return route === true && (automatic === true || enabled === true || manual === true);
}
export function mayDrainGalleryDrafts({ route, paused, blocked }) {
  return route === true && paused === false && blocked === false;
}

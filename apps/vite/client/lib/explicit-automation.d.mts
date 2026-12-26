export function readJepaAutomatic(read: () => string | null): boolean;
export function readGalleryDraftPaused(read: () => string | null): boolean;
export function mayCheckJepaRuntime(input: { route: boolean; automatic: boolean; enabled: boolean; manual: boolean }): boolean;
export function mayDrainGalleryDrafts(input: { route: boolean; paused: boolean; blocked: boolean }): boolean;

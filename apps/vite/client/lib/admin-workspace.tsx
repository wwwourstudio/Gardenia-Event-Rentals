import { createContext, useContext, useState, type ReactNode } from "react";

export type AdminPreferences = { name: string; focus: "requests" | "collection" | "editorial"; guidance: boolean; domain: string; repository: string; onboarded: boolean; dismissed: boolean };
const defaults: AdminPreferences = { name: "", focus: "requests", guidance: true, domain: "", repository: "", onboarded: false, dismissed: false };
const key = "gardenia-admin-workspace-v2";
function read(): AdminPreferences {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    if (!value || typeof value !== "object") return defaults;
    return { name: typeof value.name === "string" ? value.name : "", focus: value.focus === "collection" || value.focus === "editorial" ? value.focus : "requests", guidance: value.guidance !== false, domain: typeof value.domain === "string" ? value.domain : "", repository: typeof value.repository === "string" ? value.repository : "", onboarded: value.onboarded === true, dismissed: value.dismissed === true };
  } catch { return defaults; }
}
function useWorkspaceState() {
  const [preferences, setPreferences] = useState(read);
  // The workspace offers onboarding after the studio session is resolved.
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const save = (patch: Partial<AdminPreferences>) => {
    const next = { ...preferences, ...patch };
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { throw new Error("Your preferences could not be saved. Free browser storage and try again; your draft is still open."); }
    setPreferences(next);
  };
  return { preferences, save, onboardingOpen, setOnboardingOpen };
}
const WorkspaceContext = createContext<ReturnType<typeof useWorkspaceState> | null>(null);
export function AdminWorkspaceProvider({ children }: { children: ReactNode }) {
  const value = useWorkspaceState();
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
export function useAdminWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("AdminWorkspaceProvider is required");
  return value;
}

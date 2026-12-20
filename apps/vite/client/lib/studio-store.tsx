import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { initializeApp, getApps } from "firebase/app";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { collection, deleteDoc, doc, getFirestore, onSnapshot, runTransaction } from "firebase/firestore";
import { clientsKey, messagesKey, readLocal, persistLocal, type ClientRecord, type StudioMessage, type CloudConfig } from "./studio-data";
import { assertStudioRecordVersion, readStudioRecords } from "./studio-record-version";

function realLocalRecords<T extends { sample?: boolean }>(key: string): T[] {
  const saved = readLocal<T[]>(key, []);
  if (!Array.isArray(saved)) return [];
  const records = saved.filter(record => !record.sample);
  if (records.length !== saved.length) {
    try { persistLocal(key, records); } catch { /* Still hide sample records if storage is unavailable. */ }
  }
  return records;
}
function connectionFailure(failure: { code?: string } | Error, area: string) {
  const code = "code" in failure && typeof failure.code === "string" ? failure.code : undefined;
  if (code?.includes("permission-denied")) return `${area} access was denied. Sign in as the studio owner and confirm owner-only database rules allow access. Keep the rules enabled.`;
  if (code?.includes("unauthenticated") || code?.includes("user-token-expired")) return `Your studio session needs attention. Sign in again in Connections to load ${area.toLowerCase()}.`;
  return `${area} could not be loaded. Check your internet connection and database setup, then retry. Displayed records may be out of date.`;
}
function useStudioState() {
  const [config, setConfig] = useState<CloudConfig | null>(() => readLocal("gardenia-firebase-public-v1", null));
  const [user, setUser] = useState<User | null>(null);
  const [clients, setClients] = useState<ClientRecord[]>(() => config ? [] : realLocalRecords<ClientRecord>(clientsKey));
  const [messages, setMessages] = useState<StudioMessage[]>(() => config ? [] : realLocalRecords<StudioMessage>(messagesKey));
  const currentClients = useRef(clients);
  const currentMessages = useRef(messages);
  currentClients.current = clients;
  currentMessages.current = messages;
  const [authError, setAuthError] = useState("");
  const [loadErrors, setLoadErrors] = useState({ clients: "", messages: "" });
  const [authInitializing, setAuthInitializing] = useState(Boolean(config));
  const [recordLoading, setRecordLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const source = useRef("");
  const services = useMemo(() => {
    if (!config?.projectId || !config.apiKey || !config.authDomain || !config.appId) return null;
    try {
      const name = `gardenia-${config.projectId}`;
      const app = getApps().find(item => item.name === name) ?? initializeApp(config, name);
      return { auth: getAuth(app), db: getFirestore(app) };
    } catch { return null; }
  }, [config]);
  useEffect(() => {
    if (!services) {
      setUser(null); setAuthInitializing(false); setRecordLoading(false);
      setAuthError(config ? "The studio connection is incomplete. Review your public Firebase web configuration in Data & access." : "");
      setClients(config ? [] : realLocalRecords<ClientRecord>(clientsKey)); setMessages(config ? [] : realLocalRecords<StudioMessage>(messagesKey));
      return;
    }
    setAuthInitializing(true); setAuthError("");
    return onAuthStateChanged(services.auth, account => { setUser(account); setAuthInitializing(false); }, failure => { setAuthError(connectionFailure(failure, "Studio sign-in")); setAuthInitializing(false); });
  }, [services, config, attempt]);
  useEffect(() => {
    if (!services || !user) {
      if (config) { setClients([]); setMessages([]); }
      source.current = ""; setRecordLoading(false); setLoadErrors({ clients: "", messages: "" });
      return;
    }
    const identity = `${config?.projectId}:${user.uid}`;
    if (source.current !== identity) { setClients([]); setMessages([]); }
    source.current = identity;
    setRecordLoading(true); setLoadErrors({ clients: "", messages: "" });
    // Track each stream independently: repeated client snapshots must not mark messages loaded.
    const settled = new Set<string>();
    let active = true;
    const done = (area: string) => { if (!active) return; settled.add(area); if (settled.size === 2) setRecordLoading(false); };
    const fail = (area: "clients" | "messages", failure: { code?: string }) => {
      if (!active) return;
      setLoadErrors(previous => ({ ...previous, [area]: connectionFailure(failure, area === "clients" ? "Client records" : "Correspondence") })); done(area);
    };
    const stopClients = onSnapshot(collection(services.db, "owners", user.uid, "clients"), snapshot => {
      if (!active) return;
      setClients(snapshot.docs.map(item => ({ ...item.data(), id: item.id } as ClientRecord)).filter(client => !client.sample));
      setLoadErrors(previous => ({ ...previous, clients: "" })); done("clients");
    }, failure => fail("clients", failure));
    const stopMessages = onSnapshot(collection(services.db, "owners", user.uid, "messages"), snapshot => {
      if (!active) return;
      setMessages(snapshot.docs.map(item => ({ ...item.data(), id: item.id } as StudioMessage)).filter(message => !message.sample).sort((a, b) => b.date.localeCompare(a.date)));
      setLoadErrors(previous => ({ ...previous, messages: "" })); done("messages");
    }, failure => fail("messages", failure));
    return () => { active = false; stopClients(); stopMessages(); };
  }, [services, user, config, attempt]);
  useEffect(() => {
    if (config) return;
    const refresh = () => { setClients(realLocalRecords<ClientRecord>(clientsKey)); setMessages(realLocalRecords<StudioMessage>(messagesKey)); };
    const receive = (event: StorageEvent) => { if (event.key === clientsKey || event.key === messagesKey || event.key === null) refresh(); };
    window.addEventListener("gardenia-studio-update", refresh);
    window.addEventListener("storage", receive); window.addEventListener("focus", refresh);
    return () => { window.removeEventListener("gardenia-studio-update", refresh); window.removeEventListener("storage", receive); window.removeEventListener("focus", refresh); };
  }, [config]);
  const configure = (value: CloudConfig | null) => {
    if (value) persistLocal("gardenia-firebase-public-v1", value); else localStorage.removeItem("gardenia-firebase-public-v1");
    setAuthError(""); setLoadErrors({ clients: "", messages: "" }); setUser(null); setConfig(value);
  };
  const retryConnection = () => setAttempt(value => value + 1);
  const login = async () => {
    if (!services) throw new Error("Save valid Firebase public web configuration first.");
    await signInWithPopup(services.auth, new GoogleAuthProvider());
  };
  const logout = async () => { if (services) await signOut(services.auth); setUser(null); setClients([]); setMessages([]); };
  const saveClient = async (client: ClientRecord, expected?: ClientRecord | null) => {
    if (!client.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email.trim())) throw new Error("A client name and valid email are required. Your draft is retained.");
    if (config) {
      if (!services || !user) throw new Error("Sign in to your Google database before saving private client details.");
      const reference = doc(services.db, "owners", user.uid, "clients", client.id);
      await runTransaction(services.db, async transaction => {
        const snapshot = await transaction.get(reference);
        assertStudioRecordVersion(snapshot.exists() ? { ...snapshot.data(), id: snapshot.id } : null, expected);
        transaction.set(reference, JSON.parse(JSON.stringify(client)));
      });
    } else {
      const latest = readStudioRecords<ClientRecord>(clientsKey);
      assertStudioRecordVersion(latest.find(item => item.id === client.id), expected);
      if (latest.some(item => item.id !== client.id && item.email.trim().toLowerCase() === client.email.trim().toLowerCase())) throw new Error("This email already belongs to a saved client. Your draft is retained; reopen that client instead.");
      const next = [client, ...latest.filter(item => item.id !== client.id)]; persistLocal(clientsKey, next); currentClients.current = next; setClients(next);
    }
  };
  const saveMessage = async (message: StudioMessage, expected?: StudioMessage | null) => {
    if (config) {
      if (!services || !user) throw new Error("Sign in before saving correspondence.");
      const reference = doc(services.db, "owners", user.uid, "messages", message.id);
      await runTransaction(services.db, async transaction => {
        const snapshot = await transaction.get(reference);
        assertStudioRecordVersion(snapshot.exists() ? { ...snapshot.data(), id: snapshot.id } : null, expected);
        transaction.set(reference, JSON.parse(JSON.stringify(message)));
      });
    } else {
      const latest = readStudioRecords<StudioMessage>(messagesKey);
      assertStudioRecordVersion(latest.find(item => item.id === message.id), expected);
      const next = [message, ...latest.filter(item => item.id !== message.id)]; persistLocal(messagesKey, next); currentMessages.current = next; setMessages(next);
    }
  };
  const removeClient = async (id: string) => {
    if (config) {
      if (!services || !user) throw new Error("Sign in before deleting a client.");
      await deleteDoc(doc(services.db, "owners", user.uid, "clients", id));
    } else { const next = readStudioRecords<ClientRecord>(clientsKey).filter(item => item.id !== id); persistLocal(clientsKey, next); currentClients.current = next; setClients(next); }
  };
  const error = authError || [loadErrors.clients, loadErrors.messages].filter(Boolean).join(" ");
  return { config, configure, user, clients, messages, error, loading: authInitializing || recordLoading, authInitializing, retryConnection, login, logout, saveClient, saveMessage, removeClient, cloud: Boolean(config) };
}
const StudioContext = createContext<ReturnType<typeof useStudioState> | null>(null);
export function StudioProvider({ children }: { children: ReactNode }) { const value = useStudioState(); return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>; }
export function useStudio() { const value = useContext(StudioContext); if (!value) throw new Error("StudioProvider is required"); return value; }

export type ClientRecord = { id: string; name: string; username: string; email: string; phone: string; venue: string; eventDate: string; notes: string; stage: "Inquiry" | "Planning" | "Booked" | "Past event"; created: string; sample?: boolean };
export type StudioMessage = { id: string; clientId: string; email: string; name: string; subject: string; body: string; date: string; folder: "Inbox" | "Drafts" | "Sent"; status: "Received locally" | "Draft" | "Email app opened" | "Manually marked sent"; sample?: boolean };
export type CloudConfig = { apiKey: string; authDomain: string; projectId: string; appId: string };
export const emptyCloudConfig: CloudConfig = { apiKey: "", authDomain: "", projectId: "", appId: "" };
export function readLocal<T>(key: string, fallback: T): T { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; } catch { return fallback; } }
export function persistLocal(key: string, value: unknown) { localStorage.setItem(key, JSON.stringify(value)); }
export const clientsKey = "gardenia-studio-clients-v1";
export const messagesKey = "gardenia-studio-messages-v1";
// Local handoff only: public visitors never receive write access to private owner data.
export function captureLocalInquiry(value: { name: string; email: string; phone?: string; subject: string; body: string; date?: string; venue?: string }) {
  if (!value.email) return;
  try {
    const clients = readLocal<ClientRecord[]>(clientsKey, []);
    const found = clients.find(client => client.email.toLowerCase() === value.email.toLowerCase());
    const id = found?.id ?? crypto.randomUUID();
    const client: ClientRecord = { id, name: value.name, username: "", phone: value.phone ?? "", email: value.email, venue: value.venue ?? "", eventDate: value.date ?? "", notes: "", stage: "Inquiry", created: new Date().toISOString(), ...found };
    if (!found) persistLocal(clientsKey, [client, ...clients]);
    const messages = readLocal<StudioMessage[]>(messagesKey, []);
    const duplicate = messages.some(message => message.email === value.email && message.subject === value.subject && message.body === value.body);
    if (!duplicate) persistLocal(messagesKey, [{ id: crypto.randomUUID(), clientId: id, name: value.name, email: value.email, subject: value.subject, body: value.body, date: new Date().toISOString(), folder: "Inbox", status: "Received locally" }, ...messages]);
    window.dispatchEvent(new Event("gardenia-studio-update"));
  } catch { /* Email fallback remains usable when local storage is unavailable. */ }
}

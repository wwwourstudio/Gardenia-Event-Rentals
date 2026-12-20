import type { Order } from "./rental-store";
import type { ClientRecord } from "./studio-data";

const emailKey = (value: string) => value.trim().toLowerCase();

/** Real, addressable reservation contacts; newest booking wins per address.
 * Never let an example booking mask a real client or group blank addresses. */
export function reservationClientContacts(orders: Order[]): ClientRecord[] {
  const contacts = new Map<string, ClientRecord>();
  const realOrders = orders.filter(order => !order.sample && emailKey(order.email))
    .sort((a, b) => b.created.localeCompare(a.created) || b.id.localeCompare(a.id));
  for (const order of realOrders) {
    const key = emailKey(order.email);
    if (contacts.has(key)) continue;
    contacts.set(key, {
      id: `client-${order.id}`, name: order.customer, username: "", email: order.email.trim(),
      phone: order.phone ?? "", venue: order.address, eventDate: order.date,
      notes: `Reservation ${order.id}`,
      stage: order.status === "Confirmed" ? "Booked" : order.status === "Completed" ? "Past event" : "Inquiry",
      created: order.created,
    });
  }
  return [...contacts.values()];
}

/** Saved real records take precedence; a sample record never hides a real contact. */
export function mergeReservationContacts(clients: ClientRecord[], contacts: ClientRecord[]): ClientRecord[] {
  const savedRealEmails = new Set(clients.filter(client => !client.sample).map(client => emailKey(client.email)).filter(Boolean));
  const missing = contacts.filter(contact => !savedRealEmails.has(emailKey(contact.email)));
  const importedEmails = new Set(missing.map(contact => emailKey(contact.email)));
  return [...clients.filter(client => !client.sample || !importedEmails.has(emailKey(client.email))), ...missing];
}

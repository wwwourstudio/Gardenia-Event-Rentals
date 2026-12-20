import { useEffect, useState } from "react";

// Keep an empty/partially typed value editable without putting it in the cart.
// Only valid whole quantities affect pricing; blur restores the last valid value.
export function useRentalQuantity(date: string, update: (id: string, quantity: number) => boolean) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<Record<string, string>>({});
  useEffect(() => { setDrafts({}); setMessages({}); }, [date]);
  const clearDraft = (id: string) => setDrafts(previous => {
    const next = { ...previous }; delete next[id]; return next;
  });
  const valid = (raw: string, maximum: number) => /^\d+$/.test(raw) && Number.isSafeInteger(Number(raw)) && Number(raw) >= 1 && Number(raw) <= maximum;
  const guidance = (maximum: number) => maximum > 0 ? `Enter a whole quantity from 1 to ${maximum}.` : "No pieces are available for this date. Remove this item or change the date.";
  const edit = (id: string, raw: string, maximum: number) => {
    setDrafts(previous => ({ ...previous, [id]: raw }));
    if (valid(raw, maximum)) {
      const saved = update(id, Number(raw));
      setMessages(previous => ({ ...previous, [id]: saved ? "" : "This quantity was not saved. Check current availability and browser storage, then try again. Your estimate uses the last saved quantity." }));
    } else {
      setMessages(previous => ({ ...previous, [id]: `${guidance(maximum)} Your estimate uses the last valid quantity.` }));
    }
  };
  const finish = (id: string, quantity: number, maximum: number) => {
    if (drafts[id] !== undefined && !valid(drafts[id], maximum)) {
      setMessages(previous => ({ ...previous, [id]: `Quantity kept at ${quantity}. ${guidance(maximum)}` }));
    }
    clearDraft(id);
  };
  const adjust = (id: string, quantity: number, maximum: number) => {
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > maximum) return;
    if (!update(id, quantity)) {
      setMessages(previous => ({ ...previous, [id]: "Your change was not saved. Check availability and browser storage, then try again." }));
      return;
    }
    clearDraft(id);
    setMessages(previous => ({ ...previous, [id]: "" }));
  };
  return { value: (id: string, quantity: number) => drafts[id] ?? String(quantity), invalid: (id: string, maximum: number) => drafts[id] !== undefined && !valid(drafts[id], maximum), messages, edit, finish, adjust };
}

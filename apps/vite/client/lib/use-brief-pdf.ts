import { useRef, useState } from "react";
import { useRentals, displayDate, money } from "./rental-store";
import { useGardeniaEdit } from "./gardenia-edit";
import { editMoods } from "./gardenia-matching";
import { planningQuestions } from "./compass";
import { venueFindings } from "./venue-lens";
import { isEventDate, isGuestCount } from "./public-validation";
import type { BriefPdfData } from "../components/planning/BriefPdfDocument";

export function useBriefPdf() {
  const { eventPlan, eventDate, address, products, cart, subtotal } = useRentals();
  const { mood, ideas, venueRules } = useGardeniaEdit();
  const [exporting, setExporting] = useState(false);
  const lock = useRef(false);
  const exportPdf = async (filename: string, checkedOverride?: string[]) => {
    if (lock.current) return false;
    lock.current = true;
    setExporting(true);
    try {
      let checked = checkedOverride || [];
      if (!checkedOverride) {
        try { const saved: unknown = JSON.parse(localStorage.getItem("gardenia-planning-checklist-v1") || "[]"); if (Array.isArray(saved)) checked = saved.filter((value): value is string => typeof value === "string"); } catch { /* Export still works without storage. */ }
      }
      const selected = products.filter(product => cart.some(line => line.productId === product.id));
      const inspiration = [...ideas, ...(eventPlan.inspiration || [])].filter((idea, index, all) => all.findIndex(other => other.kind === idea.kind && other.id === idea.id) === index);
      const data: BriefPdfData = {
        prepared: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date()),
        fields: [
          ...(eventPlan.clientName.trim() ? [{ label: "Prepared for", value: eventPlan.clientName }] : []),
          ...(eventPlan.eventName.trim() ? [{ label: "Event", value: eventPlan.eventName }] : []),
          { label: "Occasion", value: eventPlan.eventType },
          { label: "Event date", value: isEventDate(eventDate) ? displayDate(eventDate) : "To be confirmed" },
          { label: "Guest count", value: isGuestCount(eventPlan.guests, 10000) ? eventPlan.guests : "To be confirmed" },
          { label: "Venue / address", value: address.trim() || "To be confirmed" },
          { label: "Direction", value: editMoods[mood].title },
          { label: "Style", value: eventPlan.style },
          { label: "Setting", value: eventPlan.setting },
          { label: "Fulfillment preference", value: eventPlan.fulfillment === "delivery" ? "Delivery · eligibility to be confirmed" : "Pickup · studio agreement required" },
          { label: "Planned tables", value: eventPlan.tables || "Not yet planned" },
          ...(eventPlan.budget ? [{ label: "Budget direction", value: eventPlan.budget }] : []),
          ...(eventPlan.focus.length ? [{ label: "Design focus", value: eventPlan.focus.join(", ") }] : []),
        ],
        rentals: cart.map(line => { const product = products.find(item => item.id === line.productId); return { name: product?.name || `Unpublished piece: ${line.productId}`, category: product?.category || "Studio review required", quantity: String(line.quantity) }; }),
        subtotal: money(subtotal),
        notes: eventPlan.notes,
        ideas: inspiration.map(idea => ({ title: idea.title, kind: idea.kind === "gallery" ? "Visual inspiration" : idea.kind === "product" ? "Rental to consider" : "Journal inspiration" })),
        venueNotes: [{ label: "Open flames", value: venueRules.flame }, { label: "Access", value: venueRules.access }, { label: "Weather backup", value: venueRules.weather }].filter(note => note.value && note.value !== "unknown").map(note => ({ ...note, value: note.value.charAt(0).toUpperCase() + note.value.slice(1) })),
        questions: Array.from(new Set([...planningQuestions(eventPlan, selected.map(product => `${product.name} ${product.category}`).join(" ")), ...venueFindings(selected, eventPlan.setting, venueRules).map(finding => finding.question)])),
        checklist: [
          { label: "Check flame & installation rules", checked: checked.includes("venue") },
          { label: "Confirm layout & measurements", checked: checked.includes("measurements") },
          { label: "Confirm access & setup windows", checked: checked.includes("logistics") },
          { label: "Review selections with Gardenia", checked: checked.includes("review") },
        ],
      };
      const { downloadEventBriefPdf } = await import("./export-event-brief");
      await downloadEventBriefPdf(data, filename);
      return true;
    } finally { lock.current = false; setExporting(false); }
  };
  return { exportPdf, exporting };
}

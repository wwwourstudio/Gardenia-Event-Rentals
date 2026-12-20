import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { contactEmail } from "../../lib/gardenia-editorial";
import { money, useRentals } from "../../lib/rental-store";
import { rentalRate } from "../../lib/quote";
import { keepsakePath } from "../../lib/celebration-notebook";
import { captureLocalInquiry } from "../../lib/studio-data";
import { notificationIsEnabled } from "../../lib/notifications";
import { saveQuoteRequest } from "../../lib/quote-requests";
import { isContactEmail, isEventDate, isGuestCount, isInspirationUrl, isOptionalPhone } from "../../lib/public-validation";
import { rentalSelectionIssue } from "../../lib/rental-selection-feedback";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { boardMessage } from "../../lib/inquiry-board";
import { useUnsavedWork } from "../../lib/use-unsaved-work";
import { atelierBoardText, clearAtelierHandoff, readAtelierHandoff, recordAtelierBrief } from "../../lib/atelier-boards";

export type QuoteRequestDraft = {
  occasion: string; date: string; flexibleDate: boolean; venue: string; guests: string;
  services: string[]; budget: string; fulfillment: string; vision: string; inspiration: string;
  name: string; email: string; phone: string; consent: boolean;
};
const draftKey = "gardenia-quote-request-v2";
const referenceKey = "gardenia-quote-reference-v2";
export const requestSteps = ["The occasion", "Your vision", "About you", "Review & send"];
type FieldIssues = Partial<Record<keyof QuoteRequestDraft, string>>;

export function useQuoteRequest() {
  const rentals = useRentals();
  const { board } = useGardeniaEdit();
  const [params] = useSearchParams();
  const [atelierBoard, setAtelierBoard] = useState(() => params.get("from") === "atelier-board" ? readAtelierHandoff() : null);
  const atelierSource = atelierBoard ? `${atelierBoard.id}:${atelierBoard.updatedAt}` : "";
  const [draft, setDraft] = useState<QuoteRequestDraft>(() => {
    const service = params.get("service");
    let sameAtelierDraft = false;
    const initial: QuoteRequestDraft = {
      occasion: rentals.eventPlan.eventType || "", date: rentals.eventDate, flexibleDate: false,
      venue: rentals.address, guests: rentals.eventPlan.guests, services: service === "floral" ? ["Floral design"] : service === "design" ? ["Event styling"] : service === "rentals" || rentals.cart.length ? ["Curated rentals"] : [],
      budget: rentals.eventPlan.budget || "", fulfillment: service === "rentals" || rentals.cart.length ? rentals.eventPlan.fulfillment === "pickup" ? "Pickup (rentals only)" : "Delivery & setup" : "Not sure yet", vision: rentals.eventPlan.notes, inspiration: "", name: rentals.eventPlan.clientName,
      email: rentals.eventPlan.email, phone: "", consent: false,
    };
    try {
      const saved = JSON.parse(sessionStorage.getItem(draftKey) || "null");
      if (saved && typeof saved === "object" && Array.isArray(saved.services)) {
        sameAtelierDraft = !!atelierSource && saved.atelierSource === atelierSource;
        for (const key of ["occasion", "date", "venue", "guests", "budget", "fulfillment", "vision", "inspiration", "name", "email", "phone"] as const) {
          if (typeof saved[key] === "string") initial[key] = saved[key];
        }
        initial.flexibleDate = saved.flexibleDate === true;
        initial.services = [...new Set<string>(saved.services.filter((value: unknown): value is string => typeof value === "string" && ["Floral design", "Event styling", "Curated rentals", "Custom installations", "Help me decide"].includes(value)))];
        const requestedService = service === "floral" ? "Floral design" : service === "design" ? "Event styling" : service === "rentals" ? "Curated rentals" : "";
        if (requestedService && !initial.services.includes(requestedService)) initial.services.push(requestedService);
      }
    } catch { /* A fresh form remains usable without browser storage. */ }
    // An explicit rental-search handoff owns event logistics, while keeping any
    // drafted contact information and creative brief intact.
    if (service === "rentals" && params.get("from") === "rental-search") {
      initial.date = rentals.eventDate;
      initial.flexibleDate = false;
      initial.venue = rentals.address;
      initial.fulfillment = rentals.eventPlan.fulfillment === "pickup" ? "Pickup (rentals only)" : "Delivery & setup";
      if (!initial.services.includes("Curated rentals")) initial.services.push("Curated rentals");
    }
    if (params.get("from") === "compass") {
      initial.occasion = rentals.eventPlan.eventType;
      initial.date = rentals.eventDate;
      initial.flexibleDate = !rentals.eventDate;
      initial.venue = rentals.address;
      initial.guests = rentals.eventPlan.guests;
      initial.fulfillment = rentals.eventPlan.fulfillment === "pickup" ? "Pickup (rentals only)" : "Delivery & setup";
      if (!initial.vision.trim()) initial.vision = rentals.eventPlan.notes;
      if (!initial.name.trim()) initial.name = rentals.eventPlan.clientName;
      if (!initial.email.trim()) initial.email = rentals.eventPlan.email;
      if (!initial.budget) initial.budget = rentals.eventPlan.budget;
    }
    if (atelierBoard && !sameAtelierDraft) {
      // An explicit ATELIER handoff replaces stale event fields, never contact details.
      const event = atelierBoard.event;
      initial.occasion = event.occasion; initial.date = event.date; initial.flexibleDate = !event.date;
      initial.venue = event.venue; initial.guests = event.guests; initial.budget = event.budget;
      initial.vision = event.notes;
      if (!initial.services.includes("Event styling")) initial.services.push("Event styling");
    }
    return initial;
  });
  const [step, setStep] = useState(0);
  const [furthest, setFurthest] = useState(0);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [failureKind, setFailureKind] = useState<"" | "storage" | "delivery">("");
  const [issues, setIssues] = useState<FieldIssues>({});
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<"" | "accepted" | "email">("");
  const hasUnsavedDetails = !saved && result !== "accepted" && Boolean(draft.name || draft.email || draft.phone || draft.vision || draft.inspiration);
  useUnsavedWork(hasUnsavedDetails || (!board.stored && board.photos.length > 0), "This inquiry or its inspiration photos could not be saved in this tab. Choose Cancel to copy the request and download your board before leaving.");
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState("");
  const [localWarning, setLocalWarning] = useState("");
  const [downloading, setDownloading] = useState(false);
  const emailExportLock = useRef(false);
  const [reference] = useState(() => {
    try { const existing = sessionStorage.getItem(referenceKey); if (existing && /^GQ-[A-F0-9]{8}$/.test(existing)) return existing; } catch { /* A reference still works without storage. */ }
    const created = `GQ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    try { sessionStorage.setItem(referenceKey, created); } catch { /* Storage is optional. */ }
    return created;
  });
  const formRef = useRef<HTMLFormElement>(null);
  const busy = useRef(false);
  const [prepared, setPrepared] = useState<{ subject: string; body: string } | null>(null);
  const [confirmedSignature, setConfirmedSignature] = useState("");
  const rentalReviewDate = draft.flexibleDate ? "" : draft.date;
  const rentalReviewSubtotal = rentals.cart.reduce((sum, line) => {
    const product = rentals.products.find(item => item.id === line.productId);
    return sum + (product ? rentalRate(product, rentalReviewDate) * line.quantity : 0);
  }, 0);
  const reviewSignature = JSON.stringify({ draft, atelierBoard, board: { title: board.title, photos: board.photos.map(photo => ({ id: photo.id, note: photo.note, palette: photo.palette })) }, inspiration: rentals.eventPlan.inspiration, style: rentals.eventPlan.style, setting: rentals.eventPlan.setting, focus: rentals.eventPlan.focus, cart: rentals.cart, products: rentals.products, blocks: rentals.blocks, orders: rentals.orders.filter(order => order.status === "Confirmed"), rentalReviewSubtotal });
  const reviewConfirmed = confirmedSignature === reviewSignature;
  const setReviewConfirmed = (value: boolean) => { setConfirmedSignature(value ? reviewSignature : ""); setError(""); setFailureKind(""); };
  const hasPlanningContext = Boolean(atelierBoard) || params.get("from") === "compass" || Boolean(rentals.eventPlan.inspiration?.length) || Boolean(board.activeId);
  const requestKind = draft.services.length === 1 && draft.services[0] === "Curated rentals" ? "Rental request" as const : "Custom design inquiry" as const;
  const canSend = notificationIsEnabled(rentals.connections, requestKind);
  useEffect(() => {
    // A completed handoff is a snapshot: later inventory updates must not erase it.
    if (result || busy.current) return;
    setConfirmedSignature(""); setPrepared(null); setCopied(false); setActionError(""); setError(""); setFailureKind("");
  }, [reviewSignature, result]);
  useEffect(() => {
    if (result === "accepted") return;
    try { sessionStorage.setItem(draftKey, JSON.stringify({ ...draft, consent: false, atelierSource })); setSaved(true); }
    catch { setSaved(false); }
  }, [draft, result, atelierSource]);

  function update<K extends keyof QuoteRequestDraft>(key: K, value: QuoteRequestDraft[K]) {
    if (busy.current || result === "accepted") return;
    setDraft(previous => ({ ...previous, [key]: value })); setError(""); setFailureKind(""); setCopied(false);
    setIssues(previous => ({ ...previous, [key]: undefined, ...(key === "flexibleDate" ? { date: undefined } : {}) }));
  }
  function toggleService(value: string) {
    if (busy.current || result === "accepted") return;
    setDraft(previous => ({ ...previous, services: previous.services.includes(value) ? previous.services.filter(item => item !== value) : [...previous.services, value] })); setError(""); setFailureKind("");
    setIssues(previous => ({ ...previous, services: undefined }));
  }
  function navigateStep(next: number) {
    if (busy.current || next < 0 || next > Math.min(furthest, 3)) return;
    if (next < 3) setConfirmedSignature("");
    setError(""); setFailureKind(""); setPrepared(null); setIssues({}); setStep(next);
    window.requestAnimationFrame(() => {
      document.getElementById("quote-request-form")?.scrollIntoView({ block: "start" });
      document.getElementById("request-step-heading")?.focus({ preventScroll: true });
    });
  }
  function validate(index: number) {
    const found: FieldIssues = {};
    if (index === 0) {
      if (!draft.occasion) found.occasion = "Occasion: choose one from the list.";
      if (!draft.flexibleDate && !isEventDate(draft.date)) found.date = draft.date ? "Event date: pick today or later." : "Event date: pick one or tick Flexible.";
      if (draft.guests && !isGuestCount(draft.guests)) found.guests = "Guests: enter a whole number.";
      if (draft.venue.length > 200) found.venue = "Venue: shorten to 200 characters.";
    }
    if (index === 1) {
      if (!draft.services.length) found.services = "Help with: tick at least one option.";
      if (draft.inspiration && (draft.inspiration.length > 2000 || !isInspirationUrl(draft.inspiration))) found.inspiration = draft.inspiration.length > 2000 ? "Inspiration link: shorten it." : "Inspiration link: start with https://";
      if (draft.vision.length > 5000) found.vision = "Vision: shorten to 5,000 characters.";
    }
    if (index === 2) {
      if (!draft.name.trim()) found.name = "Full name: enter first and last name.";
      else if (draft.name.length > 150) found.name = "Full name: shorten to 150 characters.";
      if (!draft.email.trim()) found.email = "Email: enter your email address.";
      else if (!isContactEmail(draft.email)) found.email = "Email: use the format you@site.com.";
      if (!isOptionalPhone(draft.phone)) found.phone = "Phone: use 7–15 digits or clear it.";
      if (!draft.consent) found.consent = "Permission: tick the box to continue.";
    }
    return found;
  }
  function showIssues(index: number, found: FieldIssues) {
    setStep(index); setIssues(found); setError(`${Object.keys(found).length} ${Object.keys(found).length === 1 ? "field needs" : "fields need"} a fix before you continue.`);
    window.requestAnimationFrame(() => {
      const field = Object.keys(found)[0];
      const target = document.getElementById(Object.keys(found).length > 1 ? "rq-validation-summary" : `rq-${field}`);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "center" });
    });
  }
  function buildMessage() {
    const siteBase = new URL(import.meta.env.BASE_URL, window.location.origin);
    const inspiration = (atelierBoard ? atelierBoard.references : rentals.eventPlan.inspiration || []).map(idea => `${idea.title} (${new URL(keepsakePath(idea).replace(/^\//, ""), siteBase).href})`);
    const direction = hasPlanningContext && !atelierBoard
      ? ["", `Planning direction: ${rentals.eventPlan.style}`, `Setting: ${rentals.eventPlan.setting}`, `Styling focus: ${rentals.eventPlan.focus.join(", ")}`] : [];
    const lines = rentals.cart.map(line => {
      const product = rentals.products.find(item => item.id === line.productId);
      const issue = rentalSelectionIssue(product, line.quantity, rentals.available(line.productId, rentalReviewDate), rentalReviewDate);
      return `${line.quantity} × ${product?.name ?? line.productId} — ${product ? `${money(rentalRate(product, rentalReviewDate))} each · ${money(rentalRate(product, rentalReviewDate) * line.quantity)}` : "Pricing requires studio review"}${issue ? `\n  STUDIO GUIDANCE REQUESTED: ${issue.label}. ${issue.detail}` : ""}`;
    });
    return {
      subject: `Gardenia quote request · ${draft.name.trim()} · ${reference}`,
      body: ["YOUR GARDENIA CELEBRATION", `Reference: ${reference}`, "", `Name: ${draft.name.trim()}`, `Email: ${draft.email.trim()}`, `Phone: ${draft.phone || "Not provided"}`, "", "THE OCCASION", `Event: ${draft.occasion}`, `Date: ${draft.flexibleDate ? "Flexible / still deciding" : draft.date}`, `Venue / city: ${draft.venue || "Still deciding"}`, `Guests: ${draft.guests || "Still deciding"}`, "", "THE VISION", `Services: ${draft.services.join(", ")}`, `Décor / rental budget: ${draft.budget || "Guidance requested"}`, `Pickup / delivery: ${draft.fulfillment}`, `Inspiration: ${draft.inspiration || "None shared"}`, draft.vision || "I’d love your guidance with the details.", ...direction, ...(atelierBoard ? ["", "ATTACHED ATELIER SNAPSHOT · inquiry details above take precedence if edited", atelierBoardText(atelierBoard)] : []), ...boardMessage(board.title, board.photos), ...(inspiration.length ? ["", "INSPIRATION REFERENCES · ideas, not rental selections", ...inspiration] : []), ...(lines.length ? ["", "REVIEWED RENTAL SELECTION", ...lines, `Preliminary rental subtotal: ${money(rentalReviewSubtotal)}`, `Pricing date: ${rentalReviewDate || "Flexible / base rates only"}`, "Delivery, taxes and design services are confirmed separately by the studio. Rental pricing and availability remain subject to approval."] : []), "", "I have reviewed the event details, selected rentals, quantities and delivery or pickup preference. Permission given to contact me about this inquiry. Not a confirmed booking; availability, pricing and logistics require studio approval."].join("\n"),
    };
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || result === "accepted") return;
    if (board.busy) { setError("Your photos are still being prepared. Please wait before continuing."); return; }
    setFailureKind("");
    if (step < 3) {
      const found = validate(step); if (Object.keys(found).length) { showIssues(step, found); return; }
      setFurthest(previous => Math.max(previous, step + 1)); setStep(step + 1); setIssues({}); setError("");
      window.requestAnimationFrame(() => {
        document.getElementById("quote-request-form")?.scrollIntoView({ block: "start" });
        document.getElementById("request-step-heading")?.focus({ preventScroll: true });
      });
      return;
    }
    for (let index = 0; index < 3; index++) {
      const found = validate(index); if (Object.keys(found).length) { showIssues(index, found); return; }
    }
    if (rentals.cart.some(line => !Number.isSafeInteger(line.quantity) || line.quantity < 1) || !Number.isFinite(rentalReviewSubtotal) || rentalReviewSubtotal < 0) {
      setError("Your rental selection needs attention. Adjust the quantities or remove the flagged pieces in Selected rentals & quantities, or contact Gardenia for help. Nothing has been sent.");
      return;
    }
    if (!reviewConfirmed) {
      setError("Please confirm your event details, rental quantities and delivery or pickup preference before continuing.");
      window.requestAnimationFrame(() => { document.getElementById("rq-review-confirm")?.focus(); });
      return;
    }
    const message = buildMessage(); setPrepared(message); setError(""); setActionError(""); setLocalWarning("");
    // Browser persistence is optional; it must never gate a real hosted send.
    busy.current = true; setSending(true);
    const kind = requestKind;
    const trackAtelier = (status: "prepared" | "accepted" | "unconfirmed") => {
      if (!atelierBoard) return;
      try { recordAtelierBrief(reference, atelierBoard, status); }
      catch { setLocalWarning("The inquiry outcome could not be recorded in device-local ATELIER metrics. Keep your reference; the sending outcome below is unchanged."); }
    };
    try {
      saveQuoteRequest({
        id: reference, source: kind === "Rental request" ? "Rentals" : "Design inquiry",
        name: draft.name.trim(), email: draft.email.trim(), phone: draft.phone,
        date: draft.flexibleDate ? "" : draft.date, flexibleDate: draft.flexibleDate, venue: draft.venue,
        occasion: draft.occasion, guests: draft.guests, budget: draft.budget, fulfillment: draft.fulfillment,
        services: [...draft.services], vision: draft.vision, inspiration: draft.inspiration, message: message.body,
        items: rentals.cart.map(line => { const product = rentals.products.find(item => item.id === line.productId); return { ...line, name: product?.name ?? line.productId, unitPrice: product ? rentalRate(product, rentalReviewDate) : null }; }),
      });
    } catch {
      setLocalWarning("A device copy couldn’t be saved. Keep this page open and copy or download your request before leaving.");
    }
    captureLocalInquiry({ name: draft.name.trim(), email: draft.email.trim(), phone: draft.phone, date: draft.flexibleDate ? "" : draft.date, venue: draft.venue, subject: `${kind} · ${reference}`, body: message.body });
    if (!canSend) { trackAtelier("prepared"); setResult("email"); busy.current = false; setSending(false); return; }
    try {
      await rentals.notifyStudio({ kind, reference, email: draft.email.trim(), name: draft.name.trim(), message: message.body });
      trackAtelier("accepted");
      setResult("accepted");
      if (atelierBoard) clearAtelierHandoff();
      try { sessionStorage.removeItem(draftKey); sessionStorage.removeItem(referenceKey); } catch { /* Submission is unaffected. */ }
    } catch (err) { trackAtelier("unconfirmed"); setFailureKind("delivery"); setError(err instanceof Error ? err.message : "The service didn’t confirm acceptance. Your details are still here. Check with Gardenia before sending again if delivery is uncertain."); }
    finally { busy.current = false; setSending(false); }
  }
  const emailLink = prepared ? `mailto:${contactEmail}?subject=${encodeURIComponent(prepared.subject)}&body=${encodeURIComponent(prepared.body)}` : "";
  async function copyRequest() {
    if (!prepared) return;
    setActionError("");
    try { await navigator.clipboard.writeText(`To: ${contactEmail}\nSubject: ${prepared.subject}\n\n${prepared.body}`); setCopied(true); }
    catch {
      setCopied(false); setActionError("Clipboard access is unavailable. Your complete request is selected below; use your browser’s Copy command.");
      window.requestAnimationFrame(() => { const text = document.getElementById("rq-prepared-text") as HTMLTextAreaElement | null; if (text) { const details = text.closest("details"); if (details) details.open = true; text.focus(); text.select(); } });
    }
  }
  async function downloadRequest() {
    if (!prepared || emailExportLock.current) return;
    emailExportLock.current = true; setDownloading(true);
    try {
      setActionError("");
      const subject = btoa(Array.from(new TextEncoder().encode(prepared.subject), byte => String.fromCharCode(byte)).join(""));
      const encode = (bytes: Uint8Array) => {
        let binary = "";
        for (let start = 0; start < bytes.length; start += 8192) binary += String.fromCharCode(...bytes.subarray(start, start + 8192));
        return btoa(binary).match(/.{1,76}/g)?.join("\r\n") || "";
      };
      const body = encode(new TextEncoder().encode(prepared.body));
      const headers = `To: ${contactEmail}\r\nSubject: =?UTF-8?B?${subject}?=\r\nX-Unsent: 1\r\nMIME-Version: 1.0\r\n`;
      let content = `${headers}Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${body}\r\n`;
      if (board.photos.length) {
        const { createInquiryBoardPdf } = await import("../../lib/export-inquiry-board");
        const pdf = await createInquiryBoardPdf(board.title, board.photos, reference, isInspirationUrl(draft.inspiration) ? draft.inspiration.trim() : "");
        const attachment = encode(new Uint8Array(await pdf.arrayBuffer()));
        const boundary = `Gardenia-${crypto.randomUUID()}`;
        const filename = `Gardenia-Inspiration-${reference}.pdf`;
        content = `${headers}Content-Type: multipart/mixed; boundary="${boundary}"\r\n\r\n--${boundary}\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${body}\r\n--${boundary}\r\nContent-Type: application/pdf; name="${filename}"\r\nContent-Disposition: attachment; filename="${filename}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${attachment}\r\n--${boundary}--\r\n`;
      }
      const blob = new Blob([content], { type: "message/rfc822" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a"); link.href = url; link.download = `Gardenia-${reference}.eml`;
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { setActionError("This browser couldn’t prepare the email draft. Copy your request and attach your photos or downloaded board manually."); }
    finally { emailExportLock.current = false; setDownloading(false); }
  }
  const detachAtelierBoard = () => { if (busy.current || result) return; setAtelierBoard(null); clearAtelierHandoff(); };
  return { atelierBoard, atelierHandoffMissing: params.get("from") === "atelier-board" && !atelierBoard, detachAtelierBoard, board, draft, update, toggleService, step, furthest, navigateStep, saved, error, actionError, localWarning, failureKind, issues, sending, result, reference, formRef, submit, canSend, prepared, emailLink, copyRequest, copied, downloadRequest, downloading, rentals, setResult, reviewConfirmed, setReviewConfirmed, rentalReviewDate, rentalReviewSubtotal, hasPlanningContext };
}

export type QuoteRequestController = ReturnType<typeof useQuoteRequest>;

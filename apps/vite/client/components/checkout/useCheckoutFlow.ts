import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { checkDeliveryDistance } from "../../lib/delivery";
import { dateAfter, useRentals, type Order } from "../../lib/rental-store";
import { saveQuoteRequest } from "../../lib/quote-requests";
import { appendNewPendingRentalOrder } from "../../lib/reservation-workflow";
import { isContactEmail, isEventDate, isOptionalPhone } from "../../lib/public-validation";
import { eventNotes, pricingText } from "../../lib/quote";

type FieldErrors = Partial<Record<"date" | "address" | "name" | "email" | "phone" | "terms" | "general", string>>;

export function useCheckoutFlow() {
  const rentals = useRentals();
  const { cart, cartValid, eventDate, address, eventPlan, setEventPlan, settings, total, deposit, pricing, orders, setOrders } = rentals;
  const [parameters, setParameters] = useSearchParams();
  const [step, setStep] = useState(1);
  const [furthestStep, setFurthestStep] = useState(1);
  const [phone, setPhone] = useState(() => {
    try { return sessionStorage.getItem("gardenia-checkout-phone") ?? ""; } catch { return ""; }
  });
  const [acceptedSignature, setAcceptedSignature] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [checking, setChecking] = useState(false);
  const [preparingRequest, setPreparingRequest] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [location, setLocation] = useState<{ miles: number; label: string; address: string } | null>(null);
  const abort = useRef<AbortController | null>(null);
  const preparing = useRef(false);
  const draftReference = useRef("");
  const pickup = eventPlan.fulfillment === "pickup";
  const eligible = !!location && location.address === address && location.miles <= 25;
  const currentRequest = orders.find(order => order.id === parameters.get("request"));
  const minimumConfigured = Number.isFinite(deposit) && deposit > 0;
  const reviewSignature = JSON.stringify({ cart, eventDate, address, eventPlan, phone, total, deposit, settings, products: rentals.products, blocks: rentals.blocks, orders: rentals.orders.filter(order => order.status === "Confirmed") });
  const accepted = acceptedSignature === reviewSignature;
  const setAccepted = (value: boolean) => { setAcceptedSignature(value ? reviewSignature : ""); setErrors(previous => ({ ...previous, terms: undefined })); };
  const patch = (values: Partial<typeof eventPlan>) => setEventPlan(previous => ({ ...previous, ...values }));

  useEffect(() => {
    try { sessionStorage.setItem("gardenia-checkout-phone", phone); } catch { /* The field remains usable without storage. */ }
  }, [phone]);
  useEffect(() => {
    abort.current?.abort(); setLocation(null); setLookupError(""); setChecking(false);
  }, [address, settings.deliveryOrigin, settings.originConfirmed, pickup]);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { setAcceptedSignature(""); }, [reviewSignature]);
  useEffect(() => { if (!parameters.has("request")) preparing.current = false; }, [parameters]);
  useEffect(() => { setErrors(previous => ({ ...previous, date: undefined })); }, [eventDate]);
  useEffect(() => { setErrors(previous => ({ ...previous, address: undefined })); }, [address, pickup]);
  useEffect(() => { setErrors(previous => ({ ...previous, name: undefined })); }, [eventPlan.clientName]);
  useEffect(() => { setErrors(previous => ({ ...previous, email: undefined })); }, [eventPlan.email]);
  useEffect(() => { setErrors(previous => ({ ...previous, phone: undefined })); }, [phone]);

  const focusStep = (field?: string) => window.setTimeout(() => {
    const element = document.getElementById(field || "checkout-step-heading");
    element?.focus({ preventScroll: true });
    if (field) element?.scrollIntoView({ block: "center" });
    else document.getElementById("checkout-form")?.scrollIntoView({ block: "start" });
  }, 0);
  const go = (value: number) => {
    if (preparing.current || checking || value < 1 || value > furthestStep) return;
    if (value < 3) setAcceptedSignature("");
    setStep(value); setErrors({}); setSaveFailed(false); focusStep();
  };
  const next = (value: number) => {
    setStep(value); setFurthestStep(previous => Math.max(previous, value)); setErrors({}); focusStep();
  };
  const fail = (value: number, nextErrors: FieldErrors, field?: string) => {
    const multipleFields = Object.keys(nextErrors).filter(key => key !== "general").length > 1;
    setStep(value); setErrors(nextErrors); focusStep(multipleFields ? "checkout-validation-summary" : field || (nextErrors.general ? "checkout-form-error" : undefined));
  };
  const checkAddress = async () => {
    if (checking || preparing.current) return;
    setLookupError("");
    if (!settings.originConfirmed || !settings.deliveryOrigin?.trim()) {
      setLookupError("Delivery checking is not configured yet. You can still prepare a request for the studio to review."); return;
    }
    if (address.trim().length < 12) {
      setLookupError("Enter the street address, city, state and ZIP so we can check the location."); return;
    }
    abort.current?.abort();
    const controller = new AbortController(); abort.current = controller;
    const timeout = window.setTimeout(() => {
      if (abort.current !== controller || controller.signal.aborted) return;
      controller.abort(); setChecking(false);
      setLookupError("The address check took too long. Your event details are kept. Try again, or continue with a request for Gardenia to review delivery manually.");
    }, 15000);
    setChecking(true); setLocation(null);
    try {
      const result = await checkDeliveryDistance(address, controller.signal, settings.deliveryOrigin);
      if (!controller.signal.aborted) setLocation(result);
    } catch (error) {
      if (!controller.signal.aborted) setLookupError(error instanceof TypeError ? "The address checker couldn’t connect. Check your internet connection and try again, or continue for a manual delivery review by Gardenia." : error instanceof Error ? error.message : "The address service is unavailable. Contact the studio for help.");
    } finally { window.clearTimeout(timeout); if (!controller.signal.aborted) setChecking(false); }
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (preparing.current || checking) return;
    const eventErrors: FieldErrors = {};
    if (!isEventDate(eventDate)) eventErrors.date = "Choose today or a future event date.";
    if (address.trim().length < 3 || address.length > 250) eventErrors.address = "Add your venue or event address using 3–250 characters for logistics review.";
    if (!pickup && location && !eligible) eventErrors.address = "This address is outside the standard delivery radius. Contact Gardenia for a custom arrangement, or request pickup.";
    if (!cart.length) eventErrors.general = "Your collection is empty. Add a rental piece to prepare an itemized request, or ask Gardenia for help choosing. Your event details are still here.";
    else if (!cartValid) eventErrors.general = "A few selected pieces need attention. Review the availability notes, then reduce a quantity, remove an unavailable piece or explore an alternative. Your other selections and event details are kept; nothing is reserved.";
    else if (!pricing.ready) eventErrors.general = pricing.pricingIssue || `This collection is below the ${pricing.orderMinimum.toFixed(2)} USD rental minimum by ${pricing.minimumShortfall.toFixed(2)} USD. Add rentals or contact Gardenia for a custom inquiry; your draft is kept and no surcharge was added.`;
    if (Object.keys(eventErrors).length) {
      fail(eventErrors.date || eventErrors.address ? 1 : step === 3 ? 3 : 1, eventErrors, eventErrors.date ? "checkout-date" : eventErrors.address ? "checkout-address" : undefined); return;
    }
    if (step === 1) { next(2); return; }
    const contactErrors: FieldErrors = {};
    if (!eventPlan.clientName.trim() || eventPlan.clientName.length > 100) contactErrors.name = "Enter your full name using 100 characters or fewer.";
    if (!isContactEmail(eventPlan.email) || eventPlan.email.length > 150) contactErrors.email = "Enter a valid email address, such as you@example.com, using 150 characters or fewer.";
    if (!isOptionalPhone(phone)) contactErrors.phone = "Include 7–15 digits and a country code if needed, or leave the phone number blank.";
    if (Object.keys(contactErrors).length) {
      fail(2, contactErrors, contactErrors.name ? "customer-name" : contactErrors.email ? "customer-email" : "customer-phone"); return;
    }
    if (step === 2) { next(3); return; }
    if (!accepted) { fail(3, { terms: "Confirm your event details, rental quantities and delivery or pickup preference before continuing." }, "checkout-terms"); return; }
    // This prepares a local request only. A zero/unconfigured minimum must not
    // prevent a customer from asking the studio to review their collection.
    if (!Number.isFinite(total) || total < 0 || !Number.isFinite(deposit) || deposit < 0 || deposit > total) {
      fail(3, { general: "Your estimate needs studio review. Contact Gardenia before continuing; nothing has been charged." }); return;
    }
    preparing.current = true; setPreparingRequest(true); setSaveFailed(false); setErrors({});
    await new Promise<void>(resolve => window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve())));
    if (!draftReference.current) draftReference.current = `GE-${Date.now().toString().slice(-8)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const order: Order = {
      id: draftReference.current,
      customer: eventPlan.clientName.trim(), email: eventPlan.email.trim(), phone: phone.trim(),
      date: eventDate, created: dateAfter(0), total, deposit, paid: 0, status: "Pending",
      lines: cart.map(line => ({ ...line })), address: address.trim(), sample: false,
      eventDetails: { ...eventPlan, notes: eventNotes(eventPlan), clientName: eventPlan.clientName.trim(), email: eventPlan.email.trim() },
      logistics: "Unscheduled",
      pricingSnapshot: pricing,
    };
    try {
      saveQuoteRequest({
        id: order.id, orderId: order.id, source: "Rentals", name: order.customer, email: order.email,
        phone: order.phone ?? "", date: order.date, flexibleDate: false, venue: order.address,
        occasion: eventPlan.eventType, guests: eventPlan.guests, budget: eventPlan.budget,
        fulfillment: pickup ? "Pickup requested" : "Delivery requested", services: ["Curated rentals"],
        vision: eventNotes(eventPlan), inspiration: "", message: [
          `Rental request ${order.id}`, `Event name: ${eventPlan.eventName || "Not supplied"}`,
          `Event type: ${eventPlan.eventType}`, `Setting: ${eventPlan.setting}`, `Tables: ${eventPlan.tables || "Not supplied"}`,
          `Style: ${eventPlan.style}`, `Focus: ${eventPlan.focus.join(", ")}`, `Notes: ${eventNotes(eventPlan) || "None supplied"}`,
          "", ...pricingText(pricing), "",
          "Client reviewed the event details, rental quantities and fulfillment preference before preparing this request.",
        ].join("\n"),
        items: cart.map(line => { const product = rentals.products.find(item => item.id === line.productId); return { ...line, name: product?.name ?? line.productId, unitPrice: product ? rentals.rate(product) : null }; }),
        estimate: { subtotal: rentals.subtotal, delivery: rentals.delivery, tax: rentals.tax, total, minimum: deposit },
        pricingSnapshot: pricing,
      }, () => setOrders(previous => appendNewPendingRentalOrder(previous, order)));
    } catch (error) {
      preparing.current = false; setPreparingRequest(false); setSaveFailed(true);
      const detail = error instanceof Error ? error.message : "This browser couldn’t save your rental request.";
      fail(3, { general: `${detail} Nothing has been sent or charged. Your details and selections are still here. Keep this page open and retry with the same reference, or download your estimate and contact Gardenia. Reference: ${order.id}.` });
      return;
    }
    draftReference.current = "";
    setPreparingRequest(false);
    setParameters({ request: order.id }); window.scrollTo(0, 0);
  };

  return { rentals, parameters, currentRequest, step, furthestStep, go, phone, setPhone, accepted, setAccepted, errors, checking, preparingRequest, saveFailed, lookupError, location, pickup, eligible, minimumConfigured, patch, checkAddress, submit };
}

export type CheckoutFlow = ReturnType<typeof useCheckoutFlow>;

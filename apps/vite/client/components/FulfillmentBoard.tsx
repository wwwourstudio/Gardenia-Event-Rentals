import { useId, useRef, useState } from "react";
import { GripVertical, Truck, Undo2 } from "lucide-react";
import { displayDate, useRentals, type Order, type OrderStatus } from "../lib/rental-store";
import { fulfillmentStage, fulfillmentStages, fulfillmentTransitionError, reservationTransitionError, stageStatus } from "../lib/inventory-calendar";
import { confirmAction } from "./ConfirmDialog";

type Undo = { id: string; field: "logistics"; before: Order["logistics"]; after: Order["logistics"] } | { id: string; field: "status"; before: OrderStatus; after: OrderStatus };
const reservationStages: OrderStatus[] = ["Pending", "Confirmed", "Completed", "Cancelled"];

export function FulfillmentBoard({ bookings, onOpen }: { bookings: Order[]; onOpen: (id: string) => void }) {
  const { orders, setOrders, products, blocks, settings } = useRentals();
  const id = useId();
  const dragged = useRef<string | null>(null);
  const [mode, setMode] = useState<"fulfillment" | "reservation">("fulfillment");
  const [over, setOver] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [undo, setUndo] = useState<Undo | null>(null);
  const commitMove = (order: Order, patch: Partial<Order>) => {
    try {
      setOrders(previous => {
        if (JSON.stringify(previous.find(item => item.id === order.id)) !== JSON.stringify(order)) throw new Error("This booking changed while you were moving it. Review the latest record; nothing was overwritten.");
        return previous.map(item => item.id === order.id ? { ...item, ...patch } : item);
      });
      return true;
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The move could not be saved. Your booking is unchanged."); return false; }
  };
  const move = async (orderId: string, value: string) => {
    const order = orders.find(item => item.id === orderId);
    setError(""); setMessage(""); setOver("");
    if (!order) return;
    if (mode === "reservation") {
      const next = value as OrderStatus;
      if (!reservationStages.includes(next) || order.status === next) return;
      const invalid = reservationTransitionError(order, next, products, orders, blocks, settings);
      if (invalid) { setError(invalid); return; }
      const warning = next === "Cancelled" || next === "Pending" ? "This can release committed inventory. It does not refund or cancel a Stripe payment." : "Confirm this only after independently verifying the booking and payment with your provider. This action does not charge or verify a card.";
      if (!(await confirmAction({ title: `Move ${order.id} to ${next}?`, message: `${warning} This is a browser-local record only.`, confirmLabel: `Move to ${next}`, destructive: next === "Cancelled" }))) return;
      if (!commitMove(order, { status: next })) return;
      setUndo(reservationTransitionError({ ...order, status: next }, order.status, products, orders, blocks, settings) ? null : { id: order.id, field: "status", before: order.status, after: next });
      setMessage(`${order.id} marked ${next} on this device. No payment, refund or email was triggered.`);
      return;
    }
    const next = value as NonNullable<Order["logistics"]>;
    const invalid = fulfillmentTransitionError(order, next);
    if (invalid) { setError(invalid); return; }
    if ((order.logistics ?? "Unscheduled") === next) return;
    if (!commitMove(order, { logistics: next })) return;
    setUndo(fulfillmentTransitionError({ ...order, logistics: next }, order.logistics) ? null : { id: order.id, field: "logistics", before: order.logistics, after: next });
    setMessage(`${order.id} moved to ${next}. Saved on this device; no payment or email was triggered.`);
  };
  const undoChange = () => {
    if (!undo) return;
    const order = orders.find(item => item.id === undo.id);
    if (!order || order[undo.field] !== undo.after) { setError("This booking changed again. Review its current status instead of undoing."); setUndo(null); return; }
    const invalid = undo.field === "status" ? reservationTransitionError(order, undo.before, products, orders, blocks, settings) : fulfillmentTransitionError(order, undo.before);
    if (invalid) { setError(`Cannot undo: ${invalid}`); return; }
    const change = undo;
    if (!commitMove(order, change.field === "status" ? { status: change.before } : { logistics: change.before })) return;
    setUndo(null); setError(""); setMessage(`${order.id} restored to ${change.before ?? "Unscheduled"}.`);
  };
  const stages = mode === "fulfillment" ? fulfillmentStages : reservationStages;
  const boardBookings = mode === "fulfillment" ? bookings.filter(order => order.status !== "Cancelled") : bookings;

  return <section aria-labelledby={`${id}-heading`} className="border border-border">
    <div className="flex flex-wrap items-start justify-between gap-ds-lg border-b border-border p-ds-lg">
      <div><h2 id={`${id}-heading`} className="type-label flex items-center gap-ds-sm"><Truck size={19} />Booking operations board</h2><p className="type-caption mt-ds-sm max-w-3xl text-muted-foreground">Drag a booking between stages, or use its menu with touch or keyboard. Confirmation requires recorded payment, approved logistics and available stock. Nothing here charges a card or sends an email.</p></div>
      <div role="group" aria-label="Booking board mode" className="flex border border-border"><button type="button" aria-pressed={mode === "fulfillment"} onClick={() => setMode("fulfillment")} className="type-label min-h-11 bg-background px-ds-md aria-pressed:bg-primary aria-pressed:text-primary-foreground">Delivery & pickup</button><button type="button" aria-pressed={mode === "reservation"} onClick={() => setMode("reservation")} className="type-label min-h-11 border-l border-border bg-background px-ds-md aria-pressed:bg-primary aria-pressed:text-primary-foreground">Reservation status</button></div>
    </div>
    <p className="type-caption px-ds-lg pt-ds-md text-muted-foreground">Current calendar dates and filters apply. Choose all statuses above to include cancelled bookings.</p>
    <div className="overflow-x-auto p-ds-md">
      <div data-mode={mode} className="grid min-w-[1100px] grid-cols-5 gap-ds-md data-[mode=reservation]:grid-cols-4">
        {stages.map((stage, index) => {
          const items = boardBookings.filter(order => (mode === "fulfillment" ? fulfillmentStage(order) : order.status) === stage);
          return <section key={stage} aria-label={`${stage} drop zone`} data-over={over === stage} className="min-h-56 border border-border bg-muted/40 p-ds-md data-[over=true]:bg-accent data-[over=true]:ring-2 data-[over=true]:ring-ring" onDragOver={event => { if (dragged.current) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; setOver(stage); } }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(""); }} onDrop={event => {
            event.preventDefault(); const orderId = dragged.current; dragged.current = null;
            if (orderId && bookings.some(order => order.id === orderId)) { const order = orders.find(item => item.id === orderId); if (order) void move(orderId, mode === "reservation" ? stage : stageStatus(stage as typeof fulfillmentStages[number], order.eventDetails?.fulfillment === "pickup")); }
            setOver("");
          }}>
            <div className="mb-ds-md flex items-center justify-between gap-ds-sm"><h3 className="type-label">{stage}</h3><span className="type-caption bg-background px-ds-sm py-ds-xs">{items.length}</span></div>
            <ul className="space-y-ds-sm">{items.map((order, itemIndex) => <li key={order.id} className="fulfillment-booking border border-border bg-background p-ds-md" draggable={mode === "reservation" || order.status !== "Completed"} onDragStart={event => { dragged.current = order.id; event.dataTransfer.setData("text/plain", order.id); event.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => { dragged.current = null; setOver(""); }}>
              <div className="flex items-center justify-between gap-ds-sm"><span className="type-caption text-muted-foreground">{order.id}</span><GripVertical size={15} className="text-muted-foreground" aria-hidden="true" /></div>
              <button type="button" onClick={() => onOpen(order.id)} className="type-label min-h-11 text-left underline decoration-border underline-offset-4">{order.customer}</button>
              <p className="type-caption text-muted-foreground">{displayDate(order.date)}</p>
              <p className="type-caption mt-ds-sm">{`${order.eventDetails?.fulfillment === "pickup" ? "Pickup" : "Delivery"} · ${order.status}${order.sample ? " · Sample" : ""}`}</p>
              <label htmlFor={`${id}-${order.id}`} className="type-caption mb-ds-xs mt-ds-md block">{mode === "fulfillment" ? "Fulfillment status" : "Reservation status"}</label>
              {mode === "fulfillment" ? <select id={`${id}-${order.id}`} value={order.logistics ?? "Unscheduled"} disabled={order.status === "Completed"} onChange={event => { void move(order.id, event.target.value); }} className="ds-input min-h-11 w-full"><option>Unscheduled</option><option>Scheduled</option>{order.eventDetails?.fulfillment === "pickup" ? <><option>Ready for pickup</option><option>Collected</option></> : <><option>Out for delivery</option><option>Delivered</option></>}<option>Returned</option></select> : <select id={`${id}-${order.id}`} value={order.status} onChange={event => { void move(order.id, event.target.value); }} className="ds-input min-h-11 w-full"><option>Pending</option><option>Confirmed</option><option>Completed</option><option>Cancelled</option></select>}
            </li>)}</ul>
            {!items.length && <p className="type-caption border border-dashed border-border p-ds-md text-muted-foreground">Drop a booking here</p>}
          </section>;
        })}
      </div>
    </div>
    <div className="px-ds-lg pb-ds-lg" aria-live="polite">{error && <p role="alert" className="type-caption text-destructive">{error}</p>}{message && <p className="type-caption text-success-foreground">{message}</p>}{undo && <button type="button" className="type-caption mt-ds-sm flex min-h-11 items-center gap-ds-sm underline" onClick={undoChange}><Undo2 size={14} />Undo last status change</button>}</div>
  </section>;
}

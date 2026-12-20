import { OrderReviewPanel } from "./orders/OrderReviewPanel";

// Dashboard, calendar and reservations share one guarded editor. Keeping a
// second payment/status form let older entry points bypass newer safeguards.
export function OrderDetails({ orderId, onClose }: { orderId: string | null; onClose: () => void }) {
  return <OrderReviewPanel orderId={orderId} onClose={onClose} />;
}

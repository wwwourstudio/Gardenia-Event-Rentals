import { Link } from "react-router-dom";
import { CalendarDays, CircleAlert } from "lucide-react";
import { useRentals } from "../lib/rental-store";
import { isEventDate } from "../lib/public-validation";
import { rentalSelectionIssue } from "../lib/rental-selection-feedback";

export function QuoteSelectionGuidance({ date, inquiry = false, onEditDate }: { date: string; inquiry?: boolean; onEditDate?: () => void }) {
  const { cart, products, available } = useRentals();
  const count = cart.filter(line => rentalSelectionIssue(products.find(product => product.id === line.productId), line.quantity, available(line.productId, date), date)).length;
  if (!cart.length || (!count && isEventDate(date))) return null;
  return <div role="status" aria-live="polite" aria-atomic="true" data-needs-review={count > 0} className="mb-ds-lg border border-border bg-secondary p-ds-lg data-[needs-review=true]:border-warning-foreground/30 data-[needs-review=true]:bg-warning">
    <div className="flex items-start gap-ds-md">
      {count ? <CircleAlert size={21} className="mt-ds-xs shrink-0 text-warning-foreground" aria-hidden="true" /> : <CalendarDays size={21} className="mt-ds-xs shrink-0 text-muted-foreground" aria-hidden="true" />}
      <div className="min-w-0">
        <p className="type-label">{count ? `${count} ${count === 1 ? "rental needs" : "rentals need"} review.` : "Select an event date."}</p>
        <p className="type-body mt-ds-sm text-pretty text-muted-foreground">{count ? inquiry ? "Adjust flagged pieces or include them for studio review. Stock isn’t guaranteed." : "Adjust or remove flagged pieces. Your other details are kept." : inquiry ? "Flexible dates mean preliminary prices and unconfirmed stock." : "Choose today or a future date to check stock. Browsing doesn’t reserve items."}</p>
        <div className="mt-ds-sm flex flex-wrap gap-x-ds-lg gap-y-ds-xs">
          {onEditDate && <button type="button" onClick={onEditDate} className="type-label inline-flex min-h-11 items-center underline underline-offset-4">{date ? "Revisit event date" : "Choose event date"}</button>}
          {count > 0 && <Link to="/contact" className="type-label inline-flex min-h-11 items-center underline underline-offset-4">Ask Gardenia for guidance</Link>}
        </div>
      </div>
    </div>
  </div>;
}

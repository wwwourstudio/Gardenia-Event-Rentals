export function validStripeReceiptUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port && url.hostname === "pay.stripe.com" && url.pathname.startsWith("/receipts/");
  } catch { return false; }
}

import { RequestQuoteHero } from "../components/request-quote/RequestQuoteHero";
import { QuoteRequestForm } from "../components/request-quote/QuoteRequestForm";
import { RequestQuoteNextSteps } from "../components/request-quote/RequestQuoteNextSteps";
import { MobileDisclosure } from "../components/MobileDisclosure";
import "../components/request-quote/inquiry.css";

export default function RequestQuote() {
  return <main className="design-inquiry min-h-screen bg-background text-foreground">
    <RequestQuoteHero />
    <QuoteRequestForm />
    <MobileDisclosure label="What happens after your inquiry"><RequestQuoteNextSteps /></MobileDisclosure>
  </main>;
}

import { useState } from "react";
import { ArrowUpRight, Copy, Download, Mail } from "lucide-react";
import { contactEmail } from "../../lib/gardenia-editorial";
import type { QuoteRequestController } from "./useQuoteRequest";
import { BoardFileActions } from "./InquiryInspirationBoard";

export function QuoteRequestDeliveryTools({ controller }: { controller: QuoteRequestController }) {
  const { prepared, emailLink, copyRequest, copied, downloadRequest, downloading, actionError, result, board, reference, draft } = controller;
  const [opened, setOpened] = useState(false);
  if (!prepared) return null;
  const longEmail = emailLink.length > 1800;
  return <div className="space-y-ds-md">
    {board.photos.length > 0 && <div className="border border-border bg-secondary/50 p-ds-md"><h4 className="type-label">Don’t leave your inspiration behind.</h4><p className="type-body mt-ds-sm text-muted-foreground">{result === "accepted" ? "Your links and notes were included, but your photo files were not uploaded. Download your board and email it separately using your inquiry reference." : "Open email and Copy include links and notes, not photos. Download the email draft to include the PDF board attachment, or attach the downloaded board yourself."}</p><BoardFileActions photos={board.photos} title={board.title} reference={reference} link={draft.inspiration} /></div>}
    {result !== "accepted" && <>
      <a href={emailLink} onClick={() => setOpened(true)} className="ds-button ds-button-primary min-h-12 w-full gap-ds-sm whitespace-normal sm:w-auto"><Mail size={17} aria-hidden="true" />Open email to send<ArrowUpRight size={16} aria-hidden="true" /></a>
      <p className="type-caption break-words text-muted-foreground">{`Send to ${contactEmail}. Opening your email app does not send the inquiry.`}</p>
      {opened && <p role="status" className="type-body text-muted-foreground">Review the email and press Send there. If no app opened, copy the complete request below.</p>}
      {longEmail && <p className="type-body text-warning-foreground">This is a longer request. If your email app cuts it short, paste the complete copy or download the email draft.</p>}
    </>}
    <div className="flex flex-wrap gap-x-ds-lg gap-y-ds-xs">
      <button type="button" onClick={copyRequest} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><Copy size={16} aria-hidden="true" /><span>{copied ? "Request copied" : "Copy complete request"}</span></button>
      <button type="button" disabled={downloading} onClick={() => void downloadRequest()} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4 disabled:opacity-50"><Download size={16} aria-hidden="true" /><span>{downloading ? "Preparing email draft…" : board.photos.length ? "Download email + board attachment" : "Download email draft"}</span></button>
    </div>
    {copied && <p role="status" className="type-caption text-success-foreground">{result === "accepted" ? "Copied for your records. No need to send it again." : "Copied. Paste into your email, review, and send when ready."}</p>}
    {actionError && <p role="alert" className="type-body text-destructive">{actionError}</p>}
    <details className="border-y border-border">
      <summary className="type-label min-h-12 cursor-pointer content-center">View complete request</summary>
      <label htmlFor="rq-prepared-text" className="ds-field-label mb-ds-sm block">Email address, subject & request</label>
      <textarea id="rq-prepared-text" readOnly rows={8} value={`To: ${contactEmail}\nSubject: ${prepared.subject}\n\n${prepared.body}`} onFocus={event => event.currentTarget.select()} className="ds-input type-body mb-ds-md w-full resize-y p-ds-md" />
      <p className="type-caption pb-ds-md text-muted-foreground">The .eml download is an email draft for compatible mail apps. Check its attachment before sending. If your app cannot open it, copy the text and attach the board PDF manually. Nothing is sent by downloading.</p>
    </details>
  </div>;
}

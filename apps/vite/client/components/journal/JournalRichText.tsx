import { Fragment, useMemo, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { JSONContent } from "@tiptap/core";
import { prepareStory } from "../../lib/journal-reading";
import { safeJournalLink } from "../../lib/journal-links";
import { JournalImage } from "./JournalImage";

function renderText(node: JSONContent): ReactNode {
  let text: ReactNode = node.text || "";
  for (const [index, mark] of (node.marks || []).entries()) {
    if (mark.type === "bold") text = <strong key={index}>{text}</strong>;
    if (mark.type === "italic") text = <em key={index}>{text}</em>;
    if (mark.type === "strike") text = <s key={index}>{text}</s>;
    if (mark.type === "underline") text = <u key={index}>{text}</u>;
    if (mark.type === "code") text = <code key={index}>{text}</code>;
    if (mark.type === "link") {
      const href = safeJournalLink(mark.attrs?.href);
      if (href.startsWith("/")) text = <Link key={index} to={href} className="underline underline-offset-4">{text}</Link>;
      else if (href) text = <a key={index} href={href} target={mark.attrs?.target === "_blank" && /^https?:/i.test(href) ? "_blank" : undefined} rel="noopener noreferrer" className="underline underline-offset-4">{text}</a>;
    }
  }
  return text;
}
function renderNode(node: JSONContent, index: number): ReactNode {
  const children = node.content?.map(renderNode);
  const alignment = ["left", "center", "right", "justify"].includes(node.attrs?.textAlign) ? { textAlign: node.attrs?.textAlign as CSSProperties["textAlign"] } : undefined;
  const id = typeof node.attrs?.id === "string" ? node.attrs.id : undefined;
  switch (node.type) {
    case "text": return <Fragment key={index}>{renderText(node)}</Fragment>;
    case "paragraph": return <p key={index} className="type-body" style={alignment}>{children}</p>;
    case "heading": return node.attrs?.level === 3 ? <h3 key={index} id={id} tabIndex={id ? -1 : undefined} className="type-heading" style={alignment}>{children}</h3> : <h2 key={index} id={id} tabIndex={id ? -1 : undefined} className="type-heading" style={alignment}>{children}</h2>;
    case "bulletList": return <ul key={index} className="type-body">{children}</ul>;
    case "orderedList": return <ol key={index} start={Number(node.attrs?.start) || 1} className="type-body">{children}</ol>;
    case "listItem": return <li key={index} className="type-body">{children}</li>;
    case "blockquote": return <blockquote key={index}>{children}</blockquote>;
    case "hardBreak": return <br key={index} />;
    case "horizontalRule": return <hr key={index} />;
    case "codeBlock": return <pre key={index} className="overflow-x-auto bg-secondary p-ds-md"><code className="type-caption">{children}</code></pre>;
    case "image": return node.attrs?.src ? <figure key={index} className="journal-inline-image"><div className="min-h-12 bg-secondary"><JournalImage src={String(node.attrs.src)} alt={String(node.attrs.alt || "")} loading="lazy" className="h-auto w-full" /></div>{node.attrs.caption && <figcaption className="type-caption mt-ds-sm text-muted-foreground">{String(node.attrs.caption)}</figcaption>}</figure> : null;
    default: return <Fragment key={index}>{children}</Fragment>;
  }
}

// Read pages use native semantic HTML, not a disabled editor instance. The writer
// continues to own the original Tiptap document, including its marks and alignment.
export function JournalRichText({ content, anchorSections = false }: { content: JSONContent; anchorSections?: boolean }) {
  const document = useMemo(() => anchorSections ? prepareStory(content).content : content, [content, anchorSections]);
  return <div className="journal-rich">{document.content?.map(renderNode)}</div>;
}

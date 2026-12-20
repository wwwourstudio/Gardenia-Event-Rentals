import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import { Extension, mergeAttributes } from "@tiptap/core";

const ReadingAnchors = Extension.create({
  name: "readingAnchors",
  addGlobalAttributes() {
    return [{ types: ["heading"], attributes: { id: {
      default: null,
      parseHTML: element => element.getAttribute("id"),
      renderHTML: attributes => attributes.id ? { id: attributes.id, tabindex: "-1" } : {},
    } } }];
  },
});

const CaptionedImage = Image.extend({
  addAttributes() { return { ...this.parent?.(), caption: { default: "", parseHTML: element => element.closest("figure")?.querySelector("figcaption")?.textContent || "" } }; },
  parseHTML() { return [{ tag: "img[src]" }]; },
  renderHTML({ HTMLAttributes }) {
    const { caption, ...attributes } = HTMLAttributes;
    return ["figure", { class: "journal-inline-image" }, ["img", mergeAttributes(attributes, { loading: "lazy" })], ...(caption ? [["figcaption", { class: "type-caption text-muted-foreground mt-ds-sm" }, caption]] : [])];
  },
}).configure({ allowBase64: true });

export function journalExtensions(readOnly = false) {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3], HTMLAttributes: { class: "type-heading" } },
      paragraph: { HTMLAttributes: { class: "type-body" } },
      link: { openOnClick: readOnly, HTMLAttributes: { rel: "noopener noreferrer", class: "underline underline-offset-4" } },
    }),
    CaptionedImage,
    ...(readOnly ? [ReadingAnchors] : []),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Placeholder.configure({ placeholder: "Let the story unfold…" }),
  ];
}

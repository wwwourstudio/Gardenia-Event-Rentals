import type { JSONContent } from "@tiptap/core";
import { plainText } from "./journal-types";

export function prepareStory(content: JSONContent) {
  const sections: { id: string; title: string; level: number }[] = [];
  const visit = (node: JSONContent): JSONContent => {
    let attrs = node.attrs;
    if (node.type === "heading" && plainText(node).trim()) {
      const id = `story-section-${sections.length + 1}`;
      const level = Number(node.attrs?.level) === 3 ? 3 : 2;
      sections.push({ id, title: plainText(node).trim(), level });
      attrs = { ...node.attrs, id, level };
    }
    return { ...node, ...(attrs ? { attrs } : {}), ...(node.content ? { content: node.content.map(visit) } : {}) };
  };
  return { content: visit(content), sections };
}

export const journalCategoryLink = (category: string) => `/journal?category=${encodeURIComponent(category)}#journal-stories`;

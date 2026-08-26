export type TipTapDoc = { type: 'doc'; content: unknown[] };

export const EMPTY_TIPTAP_DOC: TipTapDoc = { type: 'doc', content: [] };

export function textToTipTapDoc(text: string): TipTapDoc {
  const trimmed = text.trim();
  if (!trimmed) return EMPTY_TIPTAP_DOC;
  return {
    type: 'doc',
    content: trimmed.split(/\n\n+/).map((paragraph) => ({
      type: 'paragraph',
      content: [{ type: 'text', text: paragraph.trim() }],
    })),
  };
}

export function normalizeTipTapDoc(value: unknown): TipTapDoc {
  if (value && typeof value === 'object' && (value as TipTapDoc).type === 'doc') {
    return value as TipTapDoc;
  }
  if (typeof value === 'string') return textToTipTapDoc(value);
  return EMPTY_TIPTAP_DOC;
}

type TipTapNode = { type?: string; content?: TipTapNode[] };

/** True when the doc has headings, lists, images, quotes, etc. — not just a lone paragraph. */
export function isSubstantialTipTapDoc(value: unknown): boolean {
  const doc = normalizeTipTapDoc(value);
  const blocks = doc.content as TipTapNode[];
  if (!blocks.length) return false;
  if (blocks.length > 1) return true;
  return blocks.some((node) => nodeUsesRichBlocks(node));
}

function nodeUsesRichBlocks(node: TipTapNode): boolean {
  const rich = ['heading', 'bulletList', 'orderedList', 'blockquote', 'image', 'codeBlock'];
  if (rich.includes(node.type ?? '')) return true;
  return (node.content ?? []).some((child) => nodeUsesRichBlocks(child));
}

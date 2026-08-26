import { mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import { isSafeRichTextImageSrc, isSafeRichTextLinkHref } from './richTextSecurity';

export interface RichTextExtensionOptions {
  openOnClick: boolean;
  autolink?: boolean;
  linkOnPaste?: boolean;
}

export function createRichTextExtensions(opts: RichTextExtensionOptions) {
  const { openOnClick, autolink = true, linkOnPaste = true } = opts;

  const StrictImage = Image.extend({
    renderHTML({ HTMLAttributes }) {
      const { src, ...rest } = HTMLAttributes;
      if (!isSafeRichTextImageSrc(src as string)) {
        return [
          'p',
          {
            class:
              'text-sm text-gray-500 italic border border-dashed border-gray-300 rounded px-3 py-2 bg-gray-50',
          },
          'This image URL is not allowed and was blocked.',
        ];
      }
      return ['img', mergeAttributes(this.options.HTMLAttributes, { ...rest, src })];
    },
  });

  return [
    StarterKit,
    StrictImage.configure({
      inline: false,
      allowBase64: false,
    }),
    Link.configure({
      openOnClick,
      autolink,
      linkOnPaste,
      protocols: [],
      isAllowedUri: (href) => isSafeRichTextLinkHref(typeof href === 'string' ? href : ''),
      HTMLAttributes: {
        class: 'text-[#00A4EF] underline hover:text-[#0082be]',
        target: '_blank',
        rel: 'noopener noreferrer nofollow',
      },
    }),
    TextAlign.configure({
      types: ['heading', 'paragraph'],
    }),
  ];
}

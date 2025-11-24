import React, { Fragment } from 'react';
import escapeHTML from 'escape-html';

export const RichTextParser = ({ content }: { content: any }) => {
  if (!content?.root?.children) return null;
  return <div className="rich-text">{serialize(content.root.children)}</div>;
};

// Bitmasks for text formatting
const IS_BOLD = 1;
const IS_ITALIC = 1 << 1;
const IS_UNDERLINE = 1 << 3;

function serialize(children: any[]): React.ReactNode[] {
  return children.map((node, i) => {
    if (node.type === 'text') {
      let text = <span key={i} dangerouslySetInnerHTML={{ __html: escapeHTML(node.text) }} />;
      if (node.format & IS_BOLD) text = <strong key={i}>{text}</strong>;
      if (node.format & IS_ITALIC) text = <em key={i}>{text}</em>;
      if (node.format & IS_UNDERLINE) text = <u key={i}>{text}</u>;
      return text;
    }

    if (!node) return null;

    switch (node.type) {
      case 'heading':
        const Tag = node.tag as keyof JSX.IntrinsicElements; // h1, h2, h3
        // Use your theme classes here
        return <Tag key={i} className="font-serif font-bold mt-6 mb-3 text-[var(--on-surface)] text-xl">{serialize(node.children)}</Tag>;

      case 'paragraph':
        return (
          <p key={i} className="mb-4 leading-relaxed text-[var(--on-surface-variant)]">
            {serialize(node.children)}
          </p>
        );

      case 'list':
        const ListTag = node.tag === 'ol' ? 'ol' : 'ul';
        return (
          <ListTag key={i} className="list-inside list-disc mb-4 ml-4">
            {serialize(node.children)}
          </ListTag>
        );

      case 'listitem':
        return <li key={i} className="mb-1">{serialize(node.children)}</li>;

      default:
        return <Fragment key={i}>{serialize(node.children)}</Fragment>;
    }
  });
}
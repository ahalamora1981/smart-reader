import katex from 'katex';
import type { ReactNode } from 'react';

/**
 * Minimal inline markdown: bold, `code` and $math$ (KaTeX).
 * Math falls back to the raw source when KaTeX cannot parse it, so a broken
 * formula never blanks out the sentence around it.
 */
export function InlineText({ text, className }: { text: string; className?: string }) {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\$\$[^$]+\$\$|\$[^$]+\$)/g;
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index));
    const token = match[0];

    if (token.startsWith('**')) {
      nodes.push(
        <strong key={match.index} className="font-medium text-ink">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('$')) {
      const tex = token.startsWith('$$') ? token.slice(2, -2) : token.slice(1, -1);
      nodes.push(<Formula key={match.index} tex={tex} />);
    } else {
      nodes.push(
        <code
          key={match.index}
          className="rounded-[3px] bg-surface-soft px-[3px] py-[1px] font-mono text-[0.9em] text-body-strong"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    cursor = match.index + token.length;
  }

  if (cursor < text.length) nodes.push(text.slice(cursor));

  return <span className={className}>{nodes}</span>;
}

function Formula({ tex }: { tex: string }) {
  let html: string | null = null;

  try {
    html = katex.renderToString(tex.trim(), {
      displayMode: false,
      throwOnError: true,
      strict: false,
      trust: false,
      output: 'html',
    });
  } catch {
    html = null;
  }

  if (html === null) {
    return <code className="font-mono text-[0.9em] text-body-strong">{tex}</code>;
  }

  // KaTeX escapes its own output; no user HTML reaches the DOM.
  return <span className="katex-inline" dangerouslySetInnerHTML={{ __html: html }} />;
}

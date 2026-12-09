import type { TermEntry } from '../../types/models';

export interface ContextSource {
  term: string;
  sentence: string;
  paragraph: string;
  sectionTitle?: string;
  pageNo: number | null;
  pageText?: string;
  firstPageText?: string;
  neighborText?: string;
  glossary?: TermEntry[];
}

export interface BuiltContext {
  text: string;
  chars: number;
  included: string[];
}

const clip = (value: string, max: number) =>
  value.length <= max ? value : value.slice(0, max).replace(/\s+\S*$/, '') + ' …';

/**
 * L1 / L2 / L3 context assembly. (SPEC §7.1)
 * Priority when trimming: paragraph > page text > abstract > glossary.
 */
export function buildContext(source: ContextSource, level: 1 | 2 | 3, maxChars = 16000): BuiltContext {
  const included: string[] = ['sentence', 'paragraph'];
  const blocks: string[] = [];

  // A document-level question has no selection: the page itself is the passage.
  const hasSelection = Boolean(source.paragraph || source.sentence);
  const passage = hasSelection
    ? clip(source.paragraph || source.sentence, 1400)
    : clip(source.pageText ?? '', 4000);

  if (source.sectionTitle) blocks.push('[Section] ' + source.sectionTitle);
  blocks.push('[Passage]', passage);

  if (level >= 2) {
    if (source.pageText && hasSelection) {
      blocks.push('', '[Current page]', clip(source.pageText, 4000));
      included.push('page');
    }
    if (source.firstPageText) {
      blocks.push('', '[First page / abstract]', clip(source.firstPageText, 1500));
      included.push('abstract');
    }
  }

  if (level >= 3 && source.neighborText) {
    blocks.push('', '[Surrounding pages]', clip(source.neighborText, 10000));
    included.push('neighbors');
  }

  if (level >= 2 && source.glossary?.length) {
    const lines = source.glossary
      .filter((entry) => entry.key !== source.term.toLocaleLowerCase())
      .slice(0, 40)
      .map((entry) => '- ' + entry.term + ': ' + (entry.gloss ?? entry.definition));
    if (lines.length > 0) {
      blocks.push('', '[Glossary established earlier in this document]', clip(lines.join('\n'), 800));
      included.push('glossary');
    }
  }

  let text = blocks.join('\n');
  if (text.length > maxChars) text = text.slice(0, maxChars) + '\n…';
  return { text, chars: text.length, included };
}

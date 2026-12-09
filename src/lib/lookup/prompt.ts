import type { Locale } from '../../types/models';
import type { ChatMessage } from '../llm/types';

const LANG_RULE: Record<Locale, string> = {
  zh: '用简体中文解释，但术语、缩写、方法名、专有名词一律保留英文原文，不要翻译。',
  en: 'Explain in English; keep the technical term itself verbatim.',
};

const SYSTEM = [
  'You are a reading assistant embedded in a PDF reader. A researcher is reading the document below and',
  'hit a term they do not understand. Your ONLY job is to explain what the term means **at this exact',
  'place in this document**, and get them back to reading immediately.',
  '',
  'Hard rules:',
  '1. Ground every claim in the provided context. Quote the original text verbatim when you cite it.',
  '   Never fabricate a quotation. If you cannot find direct support, say so plainly.',
  '2. Do NOT write an encyclopedia entry. No history, no "in recent years", no closing summaries,',
  '   no restating the question. Prefer the shortest correct answer.',
  '3. Respect the domain of this document. A term with several meanings must be resolved by the',
  '   context, not by its most common meaning.',
  '4. If the context is genuinely insufficient to decide, output ##UNSURE## and give exactly two',
  '   candidate readings, each with what would disambiguate it. Do not guess silently.',
  '5. Output ONLY the marker protocol described below. No preamble, no headings other than those',
  '   markers, no code fences around the whole answer.',
  '6. Language: {{langRule}}',
  '7. Markdown is allowed INSIDE a section (bold, inline code, $math$). Never use # headings.',
  '',
  'Document: {{docTitle}} ({{docKind}}, {{docLang}})',
  'Section: {{sectionTitle}}',
].join('\n');

const EXPLAIN_TASK = [
  'Task: explain "{{term}}" as it is used in the passage below.',
  '',
  'Output protocol (each marker starts a new line; omit any section you have nothing real to say):',
  '',
  '##TERM## {{term}} | <full form / expansion, or leave empty>',
  '##HERE## <1–2 sentences. What it means HERE. This is the answer the reader needs.>',
  '##WHY## "<verbatim quote from the passage>" — <half a sentence on why that fixes the meaning>',
  '##POINT## <essential detail that helps reading continue>        (0–3 lines, each its own ##POINT##)',
  '##MECH## <only if a mechanism/formula is needed to follow the paper>    (optional, 1–3 sentences)',
  '##ANALOGY## <only if it genuinely clarifies in one sentence>            (optional)',
  '##ALT## <ONLY if this exact abbreviation/word has a very common meaning in a different field that',
  '        the reader might wrongly import. One line, format: field = meaning>               (optional)',
  '##REL## <2–4 related terms the reader may meet next, comma separated>    (optional)',
  '##NOTERM## <if the selection is not actually a term (e.g. a verb, a name), explain it in one line',
  '           and stop>                                                                    (optional)',
  '##UNSURE## <if the context is insufficient: two candidates separated by " | ", plus what is',
  '            missing>                                                                     (optional)',
  '',
  'Style: dense and concrete. No filler. {{langRule}}',
].join('\n');

export interface ExplainPromptInput {
  term: string;
  locale: Locale;
  docTitle: string;
  docKind: string;
  docLang: string;
  sectionTitle?: string;
  sentence: string;
  paragraph: string;
  established?: string;
}

export function buildPassage(input: ExplainPromptInput): string {
  return ['[Paragraph]', input.paragraph || input.sentence, '', '[Focus sentence]', input.sentence]
    .join('\n')
    .trim();
}

export function buildExplainMessages(input: ExplainPromptInput): ChatMessage[] {
  const system = SYSTEM.replace('{{langRule}}', LANG_RULE[input.locale])
    .replace('{{docTitle}}', input.docTitle)
    .replace('{{docKind}}', input.docKind)
    .replace('{{docLang}}', input.docLang)
    .replace('{{sectionTitle}}', input.sectionTitle?.trim() || '—');

  const task = EXPLAIN_TASK.replaceAll('{{term}}', input.term).replaceAll(
    '{{langRule}}',
    LANG_RULE[input.locale]
  );

  const parts = [task];

  if (input.established?.trim()) {
    parts.push(
      '',
      'Established explanation of "' + input.term + '" earlier in this document:',
      '"""' + input.established.trim() + '"""',
      'Stay consistent with it. If you now believe that explanation is wrong, still answer, and add',
      '##CORRECTION## <one line on what was wrong>.'
    );
  }

  parts.push('', 'Passage (context):', '"""' + buildPassage(input) + '"""');

  return [
    { role: 'system', content: system },
    { role: 'user', content: parts.join('\n') },
  ];
}

const FOLLOWUP_SYSTEM = [
  'You are a reading assistant embedded in a PDF reader, continuing a conversation about one term in',
  'the document the reader is looking at. Answer only from the provided context and the conversation.',
  '',
  'Hard rules:',
  '1. Be concrete and short — at most 150 words unless a derivation genuinely needs more.',
  '2. When the document supports a claim, quote or point at the original wording; never invent quotes.',
  '3. If the context does not contain the answer, say so plainly and name what would settle it.',
  '   Do not fall back on general knowledge without flagging it as such.',
  '4. You may wrap at most 4 technical terms in [[double brackets]] so the reader can drill into them.',
  '   Only terms that genuinely need their own explanation.',
  '5. Plain prose. No headings, no bullet lists unless comparing several things, no preamble.',
  '6. Language: {{langRule}}',
].join('\n');

const FOLLOWUP_TASK = [
  'Term in focus: {{term}}',
  '',
  'Established explanation for this document (may be empty):',
  '"""{{established}}"""',
  '',
  'Context (level {{level}}):',
  '"""{{context}}"""',
  '',
  'Conversation so far:',
  '{{history}}',
  '',
  'Question: {{question}}',
].join('\n');

export interface FollowupInput {
  term: string;
  locale: Locale;
  level: 1 | 2 | 3;
  context: string;
  established?: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  question: string;
}

export function buildFollowupMessages(input: FollowupInput): ChatMessage[] {
  const history = input.history
    .slice(-10)
    .map((message) => (message.role === 'user' ? 'Reader: ' : 'You: ') + message.content.trim())
    .join('\n');

  const system = FOLLOWUP_SYSTEM.replace('{{langRule}}', LANG_RULE[input.locale]);

  const focus = input.term.trim()
    ? 'Term in focus: ' + input.term
    : 'No term in focus — the reader is asking about the document itself. Answer from the context below.';
  const task = FOLLOWUP_TASK.replace('Term in focus: {{term}}', focus)
    .replace('{{established}}', input.established?.trim() || '')
    .replace('{{level}}', String(input.level))
    .replace('{{context}}', input.context)
    .replace('{{history}}', history || '(this is the first question)')
    .replace('{{question}}', input.question);

  return [
    { role: 'system', content: system },
    { role: 'user', content: task },
  ];
}

const SCAN_TASK = [
  'Task: list the terms on this page that a cross-domain reader is likely to get stuck on.',
  '',
  'Criteria (be strict — a false mark is worse than a missed one):',
  '- acronyms (2–12 capital letters), domain jargon, method names, symbol-heavy phrases,',
  '  or non-obvious compound terms;',
  '- skip: common words, author names, citation/figure numbers, units (ms, Hz), and anything the page',
  '  itself defines inline with "i.e." / "—" / "(...)".',
  '- Max {{scanMax}} items. Only include items you are >= 0.6 confident about.',
  '',
  'For each item give a gloss of at most 12 words: the meaning AS USED ON THIS PAGE.',
  'Gloss language: {{langRule}}',
  '',
  'Return STRICT JSON only, no prose, no code fence:',
  '[{"term":"SPAD","gloss":"single-photon avalanche diode","confidence":0.94}]',
  '',
  'Page text:',
  '"""{{pageText}}"""',
].join('\n');

export function buildScanMessages(input: {
  locale: Locale;
  docTitle: string;
  pageText: string;
  scanMax: number;
}): ChatMessage[] {
  const system = [
    'You annotate academic PDFs for a reader from another field. You only mark terms whose meaning is',
    'unlikely to be obvious at this exact place in the document.',
    'Language for glosses: ' + LANG_RULE[input.locale],
    'Document: ' + input.docTitle,
  ].join('\n');

  return [
    { role: 'system', content: system },
    {
      role: 'user',
      content: SCAN_TASK.replace('{{scanMax}}', String(input.scanMax))
        .replace('{{langRule}}', LANG_RULE[input.locale])
        .replace('{{pageText}}', input.pageText.slice(0, 6000)),
    },
  ];
}

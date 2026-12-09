export type DocKind = 'pdf' | 'text';
export type TextFormat = 'md' | 'txt';
export type TitleSource = 'metadata' | 'filename' | 'user';
export type ZoomPreset = number | 'fit-width' | 'fit-page';

export interface DocProgress {
  page: number;
  ratio: number;
  scrollTop: number;
  zoom: ZoomPreset;
}

export interface DocMeta {
  id: string;
  kind: DocKind;
  format?: TextFormat;
  title: string;
  titleSource: TitleSource;
  fileName: string;
  sourceLastModified: number;
  mime: string;
  sizeBytes: number;
  pageCount: number | null;
  charCount?: number;
  hasTextLayer: boolean;
  createdAt: number;
  lastOpenedAt: number;
  progress: DocProgress;
  coverDataUrl?: string;
  termCount: number;
}

export type Locale = 'zh' | 'en';

export interface LookupIntent {
  docId: string;
  docTitle: string;
  docKind: string;
  term: string;
  key: string;
  rawSelection: string;
  pageNo: number | null;
  sentence: string;
  paragraph: string;
  sectionTitle?: string;
  rect: { x: number; y: number; w: number; h: number };
  origin: 'select' | 'dbclick' | 'scan' | 'drilldown';
}

export interface TermEntry {
  id: string;
  docId: string;
  key: string;
  term: string;
  expansion?: string;
  definition: string;
  gloss?: string;
  pageNo: number | null;
  sentence: string;
  source: 'scan' | 'query';
  explainCount: number;
  createdAt: number;
  updatedAt: number;
  revisions?: Array<{ definition: string; at: number }>;
}

export interface ExplainSections {
  term?: { name: string; expansion?: string };
  here?: string;
  why?: string;
  points: string[];
  mech?: string;
  analogy?: string;
  alt?: string;
  rel: string[];
  unsure?: string;
  noterm?: string;
  correction?: string;
  overview?: string;
  items: Array<{ term: string; gloss: string }>;
  degraded?: boolean;
}

export interface ExplainRecord {
  id: string;
  docId: string;
  key: string;
  locale: Locale;
  providerId: string;
  model: string;
  ctxHash: string;
  sections: ExplainSections;
  raw: string;
  createdAt: number;
}

export interface PageScan {
  docId: string;
  pageNo: number;
  locale: Locale;
  providerId: string;
  items: Array<{ term: string; gloss: string; confidence: number }>;
  createdAt: number;
}

export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  status?: 'streaming' | 'done' | 'error' | 'aborted';
  meta?: { providerId: string; model: string; level: 1 | 2 | 3; chars: number; ms?: number };
}

export interface ConversationAnchor {
  term: string;
  expansion?: string;
  here?: string;
  quote?: string;
  pageNo: number | null;
  sentence?: string;
  paragraph?: string;
  sectionTitle?: string;
}

export interface Conversation {
  id: string;
  docId: string;
  key: string;
  kind: 'term' | 'drilldown' | 'doc';
  title: string;
  parentId?: string;
  anchor: ConversationAnchor;
  messages: ConversationMessage[];
  contextLevel: 1 | 2 | 3;
  createdAt: number;
  updatedAt: number;
}

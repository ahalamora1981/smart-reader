export interface TextInspection {
  charCount: number;
  title?: string;
}

export function decodeText(buffer: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    // Legacy Chinese documents are still mostly GBK; gb18030 is a superset.
    return new TextDecoder('gb18030').decode(buffer);
  }
}

export function inspectText(buffer: ArrayBuffer): TextInspection {
  const text = decodeText(buffer);
  const heading = /^\s{0,3}#\s+(.{1,120})$/m.exec(text);
  return {
    charCount: text.length,
    title: heading?.[1]?.trim() || undefined,
  };
}

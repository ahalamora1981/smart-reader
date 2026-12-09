import { LlmError, type ChatRequest, type ProvidersResponse } from './types';

export async function fetchProviders(): Promise<ProvidersResponse> {
  const res = await fetch('/api/providers', { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new LlmError(res.status, 'providers request failed');
  return (await res.json()) as ProvidersResponse;
}

async function readErrorMessage(res: Response) {
  const text = await res.text().catch(() => '');
  try {
    const parsed = JSON.parse(text) as { error?: { message?: string } };
    if (parsed.error?.message) return parsed.error.message;
  } catch {
    /* not JSON */
  }
  return text.slice(0, 400) || 'HTTP ' + res.status;
}

/**
 * Reads an OpenAI-compatible SSE stream and yields content deltas.
 * Kept dependency-free so the proxy and direct mode behave identically.
 */
export async function* streamChat(req: ChatRequest, signal?: AbortSignal): AsyncGenerator<string> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...req, stream: true }),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new LlmError(res.status, await readErrorMessage(res));
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let sawContent = false;
  let finishReason = '';

  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith(':') || line.startsWith('event:')) continue;
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (data === '[DONE]') return;
        try {
          const parsed = JSON.parse(data) as {
            choices?: Array<{
              delta?: { content?: string; reasoning_content?: string };
              finish_reason?: string | null;
            }>;
          };
          const choice = parsed.choices?.[0];
          if (choice?.finish_reason) finishReason = choice.finish_reason;
          const delta = choice?.delta?.content;
          if (typeof delta === 'string' && delta.length > 0) {
            sawContent = true;
            yield delta;
          }
        } catch {
          /* partial packet, ignore */
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  // Reasoning models (qwen4 / mimo) spend max_tokens on thinking first. With a small
  // budget the stream ends with finish_reason=length and zero content — surface that
  // instead of silently rendering an empty card. (See SPEC §7.3)
  if (!sawContent && finishReason === 'length') {
    throw new LlmError(
      0,
      '模型把 token 预算用在思考上了（finish_reason=length）。请增大 max_tokens 或换一个模型。'
    );
  }
}

export async function chatOnce(req: ChatRequest, signal?: AbortSignal): Promise<string> {
  let out = '';
  for await (const delta of streamChat(req, signal)) out += delta;
  return out;
}

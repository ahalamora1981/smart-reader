import type { Connect, Plugin, ViteDevServer } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';

export interface ServerProvider {
  id: string;
  label: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  endpoint: string;
}

// .env keys are read case-insensitively, because a hand-edited .env may contain
// "Model_3" while the others are "MODEL_1". (See SPEC §9.3)
function collectProviders(env: Record<string, string>): ServerProvider[] {
  const upper: Record<string, string> = {};
  for (const key of Object.keys(env)) upper[key.toUpperCase()] = env[key];

  const out: ServerProvider[] = [];
  for (let n = 1; n <= 9; n++) {
    const label = upper['PROVIDER_' + n];
    const baseUrl = upper['BASE_URL_' + n];
    const apiKey = upper['API_KEY_' + n];
    const model = upper['MODEL_' + n] || '';
    if (!label && !baseUrl && !apiKey) continue;
    if (!label || !baseUrl || !apiKey) {
      console.warn('[llmProxy] provider #' + n + ' skipped (need PROVIDER_n / BASE_URL_n / API_KEY_n)');
      continue;
    }
    out.push({ id: 'p' + n, label, baseUrl, apiKey, model, endpoint: normalizeEndpoint(baseUrl) });
  }
  return out;
}

// Three families of OpenAI-compatible endpoints, in order of specificity. (See SPEC §9.3)
export function normalizeEndpoint(baseUrl: string): string {
  const url = baseUrl.trim().replace(/\/+$/, '');
  if (url.includes('/chat/completions')) return url;
  if (/\/v\d+[a-z0-9]*$/i.test(url)) return url + '/chat/completions';
  return url + '/v1/chat/completions';
}

function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 8_000_000) {
        reject(new Error('request body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

export function llmProxy(env: Record<string, string>): Plugin {
  const providers = collectProviders(env);
  const byId = new Map(providers.map((p) => [p.id, p]));

  async function handleProviders(_req: IncomingMessage, res: ServerResponse) {
    sendJson(res, 200, {
      mode: 'proxy',
      providers: providers.map((p) => ({
        id: p.id,
        label: p.label,
        model: p.model,
        endpoint: p.endpoint,
      })),
    });
  }

  async function handleChat(req: IncomingMessage, res: ServerResponse) {
    let body: Record<string, any>;
    try {
      body = await readJson(req);
    } catch {
      sendJson(res, 400, { error: { message: 'invalid JSON body' } });
      return;
    }

    const provider = byId.get(String(body.providerId || ''));
    if (!provider) {
      sendJson(res, 404, { error: { message: 'unknown provider: ' + String(body.providerId) } });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60_000);

    try {
      const upstream = await fetch(provider.endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + provider.apiKey,
        },
        body: JSON.stringify({
          model: body.model || provider.model,
          messages: body.messages ?? [],
          temperature: body.temperature ?? 0.3,
          max_tokens: body.max_tokens ?? 800,
          stream: true,
        }),
      });

      if (!upstream.ok || !upstream.body) {
        const text = await upstream.text().catch(() => '');
        console.warn('[llmProxy] ' + provider.label + ' -> HTTP ' + upstream.status);
        sendJson(res, upstream.status || 502, {
          error: { message: text.slice(0, 900) || 'upstream error', provider: provider.id, endpoint: provider.endpoint },
        });
        return;
      }

      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });

      const reader = upstream.body.getReader();
      const onClose = () => controller.abort();
      res.on('close', onClose);
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          res.write(Buffer.from(value));
        }
        res.end();
      } finally {
        res.off('close', onClose);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn('[llmProxy] chat failed: ' + message);
      if (!res.headersSent) sendJson(res, 502, { error: { message } });
      else res.end();
    } finally {
      clearTimeout(timer);
    }
  }

  function attach(middlewares: Connect.Server) {
    middlewares.use('/api/providers', (req, res) => {
      void handleProviders(req, res);
    });
    middlewares.use('/api/chat', (req, res) => {
      if (req.method === 'OPTIONS') {
        res.writeHead(204).end();
        return;
      }
      void handleChat(req, res);
    });
  }

  return {
    name: 'smart-reader:llm-proxy',
    configureServer(server: ViteDevServer) {
      attach(server.middlewares);
      const list = providers.map((p) => p.label + ' (' + p.id + ') -> ' + p.endpoint).join('\n           ');
      console.log('[llmProxy] ' + providers.length + ' provider(s):\n           ' + list);
    },
    configurePreviewServer(server) {
      attach(server.middlewares);
    },
  };
}

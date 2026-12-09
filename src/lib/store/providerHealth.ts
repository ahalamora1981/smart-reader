import { create } from 'zustand';
import { chatOnce } from '../llm/client';

export type ProviderStatus =
  | { state: 'idle' }
  | { state: 'testing' }
  | { state: 'ok'; ms: number }
  | { state: 'timeout' }
  | { state: 'error'; message: string };

/** A provider that needs longer than this is treated as unreachable. */
export const HEALTH_TIMEOUT_MS = 10_000;

interface ProviderLike {
  id: string;
}

interface HealthStore {
  status: Record<string, ProviderStatus>;
  /** Runs once per app start, so the settings list always shows live health. */
  auto: (providers: ProviderLike[], prompt: string) => void;
  run: (providers: ProviderLike[], prompt: string) => Promise<void>;
}

let autoStarted = false;
let running = false;

export const useProviderHealth = create<HealthStore>()((set, get) => ({
  status: {},

  auto: (providers, prompt) => {
    if (autoStarted || providers.length === 0) return;
    autoStarted = true;
    void get().run(providers, prompt);
  },

  run: async (providers, prompt) => {
    if (running || providers.length === 0) return;
    running = true;

    set({
      status: Object.fromEntries(providers.map((item) => [item.id, { state: 'testing' as const }])),
    });

    await Promise.all(
      providers.map(async (item) => {
        const startedAt = performance.now();
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);

        try {
          await chatOnce(
            {
              providerId: item.id,
              messages: [{ role: 'user', content: prompt }],
              temperature: 0.3,
              max_tokens: 300,
            },
            controller.signal
          );
          set((current) => ({
            status: { ...current.status, [item.id]: { state: 'ok', ms: Math.round(performance.now() - startedAt) } },
          }));
        } catch (error) {
          const aborted = (error as Error)?.name === 'AbortError';
          if (aborted) {
            set((current) => ({ status: { ...current.status, [item.id]: { state: 'timeout' } } }));
          } else {
            const message = error instanceof Error ? error.message : String(error);
            set((current) => ({
              status: { ...current.status, [item.id]: { state: 'error', message: message.slice(0, 200) } },
            }));
          }
        } finally {
          window.clearTimeout(timer);
        }
      })
    );

    running = false;
  },
}));

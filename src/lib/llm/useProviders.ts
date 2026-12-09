import { useEffect, useState } from 'react';
import { fetchProviders } from './client';
import type { ProviderInfo } from './types';

interface ProvidersState {
  status: 'loading' | 'ready' | 'error';
  mode: 'proxy' | 'direct' | 'unknown';
  providers: ProviderInfo[];
  error?: string;
}

let cache: ProvidersState | null = null;

export function useProviders() {
  const [state, setState] = useState<ProvidersState>(
    cache ?? { status: 'loading', mode: 'unknown', providers: [] }
  );

  useEffect(() => {
    if (cache) return;
    let alive = true;
    fetchProviders()
      .then((res) => {
        const next: ProvidersState = {
          status: 'ready',
          mode: res.mode,
          providers: res.providers,
        };
        cache = next;
        if (alive) setState(next);
      })
      .catch((err: Error) => {
        const next: ProvidersState = {
          status: 'error',
          mode: 'unknown',
          providers: [],
          error: err.message,
        };
        if (alive) setState(next);
      });
    return () => {
      alive = false;
    };
  }, []);

  return state;
}

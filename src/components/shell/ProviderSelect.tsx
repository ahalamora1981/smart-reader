import { useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { Dropdown } from '../ui/Dropdown';
import { useSettings } from '../../lib/store/settings';
import { useProviders } from '../../lib/llm/useProviders';
import { useT } from '../../lib/i18n';
import { cn } from '../../lib/utils';

export function ProviderSelect() {
  const t = useT();
  const providerId = useSettings((s) => s.providerId);
  const setProviderId = useSettings((s) => s.setProviderId);
  const state = useProviders();

  useEffect(() => {
    if (state.status === 'ready' && !providerId && state.providers[0]) {
      setProviderId(state.providers[0].id);
    }
  }, [state, providerId, setProviderId]);

  const current = state.providers.find((p) => p.id === providerId);
  const dot =
    state.status === 'ready'
      ? 'bg-success'
      : state.status === 'loading'
        ? 'bg-muted-soft animate-pulse'
        : 'bg-error';

  const label =
    state.status === 'loading'
      ? t('provider.loading')
      : state.status === 'error'
        ? t('provider.error')
        : current?.label ?? t('provider.empty');

  return (
    <Dropdown
      width={252}
      items={
        state.providers.length > 0
          ? state.providers.map((provider) => ({
              key: provider.id,
              label: provider.label,
              hint: provider.model,
              active: provider.id === providerId,
              onSelect: () => setProviderId(provider.id),
            }))
          : [{ key: 'none', label: label, disabled: true }]
      }
      footer={
        <div className="space-y-1 px-1 pb-0.5">
          <p className="text-[10.5px] leading-relaxed text-muted-soft">
            {state.mode === 'proxy'
              ? t('settings.modeProxy')
              : state.mode === 'direct'
                ? t('settings.modeDirect')
                : t('settings.modeUnknown')}
          </p>
        </div>
      }
      trigger={() => (
        <span className="inline-flex h-9 max-w-[180px] items-center gap-2 rounded-[9px] border border-hairline bg-canvas px-2.5 text-[14px] text-body transition-colors duration-150 hover:border-hairline-strong hover:text-ink sm:h-11 sm:max-w-[210px] sm:px-3 sm:text-[15.5px]">
          <span className={cn('h-[6px] w-[6px] shrink-0 rounded-full', dot)} />
          <span className="truncate">{label}</span>
          <ChevronDown size={15} strokeWidth={1.8} className="shrink-0 text-muted-soft" />
        </span>
      )}
    />
  );
}

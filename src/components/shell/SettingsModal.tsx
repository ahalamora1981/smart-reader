import { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Toggle } from '../ui/Toggle';
import { Segmented } from '../ui/Segmented';
import { useSettings, type Locale } from '../../lib/store/settings';
import { useProviders } from '../../lib/llm/useProviders';
import { useProviderHealth } from '../../lib/store/providerHealth';
import { useT } from '../../lib/i18n';
import { cn } from '../../lib/utils';

const CONTEXT_LEVELS = [
  { value: '1', label: 'panel.level1', hint: 'panel.level1Hint' },
  { value: '2', label: 'panel.level2', hint: 'panel.level2Hint' },
  { value: '3', label: 'panel.level3', hint: 'panel.level3Hint' },
] as const;

function Row({
  title,
  desc,
  children,
  action,
  stacked = false,
}: {
  title: string;
  desc?: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  stacked?: boolean;
}) {
  return (
    <div className="border-b border-hairline-soft py-4 last:border-0">
      <div className={cn('flex gap-6', stacked ? 'flex-col' : 'items-start justify-between')}>
        <div className={cn('min-w-0', stacked && 'flex w-full items-start justify-between gap-4')}>
          <div className="min-w-0">
            <p className="text-[17px] font-medium text-ink">{title}</p>
            {desc && <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">{desc}</p>}
          </div>
          {action}
        </div>
        {children}
      </div>
    </div>
  );
}

export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const locale = useSettings((s) => s.locale);
  const setLocale = useSettings((s) => s.setLocale);
  const providerId = useSettings((s) => s.providerId);
  const setProviderId = useSettings((s) => s.setProviderId);
  const contextLevel = useSettings((s) => s.contextLevel);
  const setContextLevel = useSettings((s) => s.setContextLevel);
  const pdfTint = useSettings((s) => s.pdfTint);
  const setPdfTint = useSettings((s) => s.setPdfTint);
  const debug = useSettings((s) => s.debug);
  const toggleDebug = useSettings((s) => s.toggleDebug);
  const state = useProviders();

  const status = useProviderHealth((store) => store.status);
  const testing = Object.values(status).some((item) => item.state === 'testing');

  // Health is measured once on app start and refreshable on demand.
  useEffect(() => {
    useProviderHealth.getState().auto(state.providers, t('settings.testPrompt'));
  }, [state.providers, t]);

  const testAll = () => useProviderHealth.getState().run(state.providers, t('settings.testPrompt'));

  return (
    <Modal open={open} onClose={onClose} title={t('settings.title')} subtitle={t('settings.subtitle')}>
      <Row title={t('settings.language')} desc={t('settings.languageDesc')}>
        <Segmented<Locale>
          value={locale}
          onChange={setLocale}
          items={[
            { value: 'zh', label: '中文' },
            { value: 'en', label: 'English' },
          ]}
        />
      </Row>

      <Row
        title={t('settings.model')}
        stacked
        action={
          <Button size="sm" variant="secondary" onClick={testAll} disabled={testing || state.providers.length === 0}>
            {testing ? t('settings.testing') : t('settings.test')}
          </Button>
        }
      >
        <div className="-mt-1 space-y-1">
          {state.providers.map((provider) => {
            const active = provider.id === providerId;
            return (
              <button
                key={provider.id}
                type="button"
                onClick={() => setProviderId(provider.id)}
                className={cn(
                  'flex w-full items-start gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors duration-150',
                  active ? 'border-hairline-strong bg-surface-soft' : 'border-transparent hover:bg-surface-soft/60'
                )}
              >
                <span
                  className={cn(
                    'mt-[5px] h-[7px] w-[7px] shrink-0 rounded-full',
                    active ? 'bg-primary' : 'bg-hairline-strong'
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="text-[16px] font-medium text-ink">{provider.label}</span>
                    <span className="truncate font-mono text-[13px] text-muted">{provider.model}</span>
                  </span>
                </span>

                <span className="flex shrink-0 items-center gap-1.5 pt-[3px]">
                  {status[provider.id]?.state === 'testing' && (
                    <Loader2 size={14} className="animate-spin text-muted" />
                  )}
                  {status[provider.id]?.state === 'ok' && (
                    <>
                      <Check size={13} strokeWidth={2} className="text-primary" />
                      <span className="font-mono text-[12.5px] text-muted">
                        {((status[provider.id] as { ms: number }).ms / 1000).toFixed(1)}s
                      </span>
                    </>
                  )}
                  {status[provider.id]?.state === 'timeout' && (
                    <span className="text-[12.5px] text-warning" title={t('settings.testTimeoutHint')}>
                      {t('settings.testTimeout')}
                    </span>
                  )}
                  {status[provider.id]?.state === 'error' && (
                    <span
                      className="text-[12.5px] text-warning"
                      title={(status[provider.id] as { message: string }).message}
                    >
                      {t('settings.testFail')}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
          {state.status === 'error' && (
            <p className="px-3 py-2 text-[14px] text-error">{t('provider.error')}: {state.error}</p>
          )}
        </div>

      </Row>

      <Row title={t('settings.context')} desc={t('settings.contextDesc')} stacked>
        <div className="mt-1 space-y-2.5">
          <Segmented<'1' | '2' | '3'>
            value={String(contextLevel) as '1' | '2' | '3'}
            onChange={(value) => setContextLevel(Number(value) as 1 | 2 | 3)}
            items={[
              { value: '1', label: t('settings.contextShort1') },
              { value: '2', label: t('settings.contextShort2') },
              { value: '3', label: t('settings.contextShort3') },
            ]}
          />

          <ul className="space-y-1.5">
            {CONTEXT_LEVELS.map((item) => {
              const active = Number(item.value) === contextLevel;
              return (
                <li key={item.value} className="flex gap-2.5 text-[13.5px] leading-[1.55]">
                  <span
                    className={cn(
                      'mt-[7px] h-[5px] w-[5px] shrink-0 rounded-full',
                      active ? 'bg-primary' : 'bg-hairline-strong'
                    )}
                  />
                  <span className="min-w-0">
                    <span className={cn(active ? 'text-ink' : 'text-muted')}>{t(item.label)}</span>
                    <span className={cn('ml-1.5', active ? 'text-body' : 'text-muted-soft')}>
                      {t(item.hint)}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </Row>

      <Row title={t('settings.pdfTint')} desc={t('settings.pdfTintDesc')}>
        <Toggle checked={pdfTint} onChange={setPdfTint} label={t('settings.pdfTint')} />
      </Row>

      <Row title={t('settings.debug')} desc="latency · context size · endpoint">
        <Toggle checked={debug} onChange={toggleDebug} label={t('settings.debug')} />
      </Row>

      <div className="flex items-center justify-between py-4">
        <p className="text-[13px] text-muted-soft">
          {state.mode === 'proxy'
            ? t('settings.modeProxy')
            : state.mode === 'direct'
              ? t('settings.modeDirect')
              : t('settings.modeUnknown')}
        </p>
        <Button size="sm" variant="secondary" onClick={onClose}>
          {t('settings.close')}
        </Button>
      </div>
    </Modal>
  );
}

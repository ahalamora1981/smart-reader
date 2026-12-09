import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Locale = 'zh' | 'en';

interface SettingsState {
  locale: Locale;
  providerId: string;
  scanEnabled: boolean;
  pdfTint: boolean;
  panelWidth: number;
  contextLevel: 1 | 2 | 3;
  debug: boolean;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  setProviderId: (id: string) => void;
  setScanEnabled: (value: boolean) => void;
  setPdfTint: (value: boolean) => void;
  setContextLevel: (level: 1 | 2 | 3) => void;
  toggleDebug: () => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      locale: 'zh',
      providerId: '',
      scanEnabled: true,
      pdfTint: false,
      panelWidth: 420,
      contextLevel: 1,
      debug: false,
      setLocale: (locale) => set({ locale }),
      toggleLocale: () => set((s) => ({ locale: s.locale === 'zh' ? 'en' : 'zh' })),
      setProviderId: (providerId) => set({ providerId }),
      setScanEnabled: (scanEnabled) => set({ scanEnabled }),
      setPdfTint: (pdfTint) => set({ pdfTint }),
      setContextLevel: (contextLevel) => set({ contextLevel }),
      toggleDebug: () => set((s) => ({ debug: !s.debug })),
    }),
    { name: 'sr.settings.v2' }
  )
);

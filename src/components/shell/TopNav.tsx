import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Settings2 } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { LocaleToggle } from './LocaleToggle';
import { ProviderSelect } from './ProviderSelect';
import { SettingsModal } from './SettingsModal';
import { IconButton } from '../ui/IconButton';
import { useT } from '../../lib/i18n';

export function TopNav({ right }: { right?: ReactNode }) {
  const t = useT();
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <>
      {/* Same height, padding rhythm and type scale as the reader top bar. */}
      <header className="sticky top-0 z-40 h-14 border-b border-hairline bg-canvas/92 backdrop-blur-[6px] sm:h-[76px]">
        <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="group flex items-center gap-2.5 rounded-[6px] focus-visible:outline-none">
            <BrandMark size={17} className="transition-opacity duration-150 group-hover:opacity-70" />
            <span className="hidden text-[15px] font-medium tracking-[-0.01em] text-ink sm:inline sm:text-[19px]">{t('nav.brand')}</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {right}
            <LocaleToggle />
            <ProviderSelect />
            <IconButton
              size={44}
              onClick={() => setSettingsOpen(true)}
              aria-label={t('nav.settings')}
              className="h-9 w-9 sm:h-11 sm:w-11"
            >
              <Settings2 size={24} strokeWidth={1.6} className="h-[21px] w-[21px] sm:h-6 sm:w-6" />
            </IconButton>
          </div>
        </div>
      </header>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}

import { Segmented } from '../ui/Segmented';
import { useSettings, type Locale } from '../../lib/store/settings';

export function LocaleToggle() {
  const locale = useSettings((s) => s.locale);
  const setLocale = useSettings((s) => s.setLocale);
  return (
    <Segmented<Locale>
      value={locale}
      onChange={setLocale}
      className="h-9 sm:h-11"
      items={[
        { value: 'zh', label: '中' },
        { value: 'en', label: 'EN' },
      ]}
    />
  );
}

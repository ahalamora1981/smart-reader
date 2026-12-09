import { useSettings } from '../store/settings';
import { en } from './en';
import { zh, type MessageKey } from './zh';

export type { MessageKey };

const dictionaries = { zh, en };

export function translate(locale: 'zh' | 'en', key: MessageKey, vars?: Record<string, string | number>) {
  let text: string = dictionaries[locale][key] ?? zh[key] ?? key;
  if (vars) {
    for (const name of Object.keys(vars)) {
      text = text.split('{' + name + '}').join(String(vars[name]));
    }
  }
  return text;
}

export function useT() {
  const locale = useSettings((s) => s.locale);
  return (key: MessageKey, vars?: Record<string, string | number>) => translate(locale, key, vars);
}

export function useLocale() {
  return useSettings((s) => s.locale);
}

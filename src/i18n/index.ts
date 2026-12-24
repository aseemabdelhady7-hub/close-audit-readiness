import { prefs, type Prefs } from '../state/prefs';
import { useStore } from '../state/store';
import { strings, type StringKey } from './strings';

export type Lang = Prefs['lang'];
export type Translate = (key: StringKey, values?: Record<string, string | number>) => string;

export function translate(lang: Lang, key: StringKey, values: Record<string, string | number> = {}) {
  return strings[key][lang].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}

export function useI18n(): { lang: Lang; t: Translate } {
  const { lang } = useStore(prefs);
  return { lang, t: (key, values) => translate(lang, key, values) };
}

/** Western digits in both languages, so figures read the same as in Excel. */
export function monthName(lang: Lang, month: number): string {
  const locale = lang === 'ar' ? 'ar-EG-u-nu-latn-ca-gregory' : 'en-GB';
  return new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(2024, month - 1, 1)),
  );
}

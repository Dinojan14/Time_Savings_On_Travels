import type { LanguageCode } from '../types';

export function timeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export type TimeWindow = 'all' | 'morning' | 'afternoon' | 'evening';

export function matchesTimeWindow(hhmm: string, windowType: TimeWindow): boolean {
  if (windowType === 'all') return true;
  const mins = timeToMinutes(hhmm);
  if (windowType === 'morning') return mins >= 240 && mins < 720;
  if (windowType === 'afternoon') return mins >= 720 && mins < 1020;
  return mins >= 1020;
}

export function getLocalizedField<T extends Record<string, unknown>>(
  item: T,
  baseKey: string,
  lang: LanguageCode
): string {
  const localizedKey = `${baseKey}_${lang}`;
  const fallbackKey = `${baseKey}_en`;
  const val = item[localizedKey];
  if (typeof val === 'string' && val.trim().length > 0) return val;
  const fb = item[fallbackKey];
  return typeof fb === 'string' ? fb : '';
}

export function getLocalizedName(
  item: { name_en: string; name_ta: string; name_si: string },
  lang: LanguageCode
): string {
  if (lang === 'ta' && item.name_ta) return item.name_ta;
  if (lang === 'si' && item.name_si) return item.name_si;
  return item.name_en;
}

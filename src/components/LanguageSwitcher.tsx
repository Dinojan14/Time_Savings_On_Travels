import { useTranslation } from 'react-i18next';
import { useLanguage } from '../hooks/useLanguage';
import type { LanguageCode } from '../types';

type Props = {
  variant?: 'compact' | 'stacked';
};

const LANGUAGES: Array<{ code: LanguageCode; labelKey: string; native: string }> = [
  { code: 'en', labelKey: 'lang.en', native: 'English' },
  { code: 'ta', labelKey: 'lang.ta', native: 'தமிழ்' },
  { code: 'si', labelKey: 'lang.si', native: 'සිංහල' },
];

export function LanguageSwitcher({ variant = 'compact' }: Props) {
  const { t } = useTranslation();
  const { currentLanguage, setLanguage } = useLanguage();

  if (variant === 'stacked') {
    return (
      <div
        className="flex flex-col gap-3"
        role="group"
        aria-label={t('lang.selectLabel')}
      >
        {LANGUAGES.map((lang) => {
          const active = currentLanguage === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              aria-pressed={active}
              className={`w-full rounded-xl px-5 py-3.5 text-center text-base font-semibold transition-all shadow-sm border ${
                active
                  ? 'bg-busNavy text-white border-busNavy shadow-md scale-[1.01]'
                  : 'bg-white/90 text-slate-800 border-slate-300 hover:bg-white hover:border-busNavy/50'
              }`}
            >
              {lang.native}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className="inline-flex items-center rounded-full bg-white/80 p-1 shadow-sm border border-slate-300/70"
      role="group"
      aria-label={t('lang.selectLabel')}
    >
      {LANGUAGES.map((lang) => {
        const active = currentLanguage === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => setLanguage(lang.code)}
            aria-pressed={active}
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              active
                ? 'bg-busNavy text-white'
                : 'text-slate-700 hover:bg-slate-200/70'
            }`}
          >
            {lang.native}
          </button>
        );
      })}
    </div>
  );
}

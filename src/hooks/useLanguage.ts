import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { persistLanguage } from '../i18n';
import type { LanguageCode } from '../types';

export function useLanguage() {
  const { i18n } = useTranslation();
  const currentLanguage = (
    i18n.language === 'ta' || i18n.language === 'si' ? i18n.language : 'en'
  ) as LanguageCode;

  const setLanguage = useCallback(
    (lang: LanguageCode) => {
      i18n.changeLanguage(lang);
      persistLanguage(lang);
      document.documentElement.lang = lang;
    },
    [i18n]
  );

  return { currentLanguage, setLanguage };
}

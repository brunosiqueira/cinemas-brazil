import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import { resolveLocale, supportedLocales } from './i18n/locale';
import { resources } from './i18n/resources';

export const i18nReady = i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'pt-BR',
    supportedLngs: [...supportedLocales],
    load: 'currentOnly',
    defaultNS: 'translation',
    detection: {
      order: ['navigator'],
      caches: [],
      convertDetectedLanguage: resolveLocale,
    },
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  });

export default i18n;

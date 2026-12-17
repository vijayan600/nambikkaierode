import taExtra from '../i18n/ta-extra.json';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '../i18n/en.json';
import ta from '../i18n/ta.json';
let language = 'en'; try { language = localStorage.getItem('nambikkai-language') || 'en'; } catch { /* optional storage */ }
i18n.use(initReactI18next).init({ resources: { en: { translation: en }, ta: { translation: { ...ta, ...taExtra } } }, lng: language, fallbackLng: 'en', keySeparator: false, interpolation: { escapeValue: false } });
if (typeof document !== 'undefined') document.documentElement.lang = language;
export default i18n;

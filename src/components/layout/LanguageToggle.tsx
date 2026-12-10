import { t as tr } from 'i18next';
import { useTranslation } from 'react-i18next';
export default function LanguageToggle() { const { i18n } = useTranslation(); return <button className="language" onClick={() => { const next = i18n.language === 'ta' ? 'en' : 'ta'; void i18n.changeLanguage(next); document.documentElement.lang = next; try {
    localStorage.setItem('nambikkai-language', next);
}
catch { /* optional */ } }} aria-label={tr("Switch between English and Tamil")}>{i18n.language === 'ta' ? 'English' : 'தமிழ்'}</button>; }

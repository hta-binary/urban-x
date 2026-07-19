import { createContext, useContext, ReactNode } from 'react';
import { Lang, TranslationKey, t as translate } from './i18n';

interface LangContextType {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TranslationKey) => string;
}

// English-only: keep the context so existing useLang() calls keep working,
// but always return the English string. setLang is a no-op.
const LangContext = createContext<LangContextType | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const value: LangContextType = {
    lang: 'en',
    setLang: () => {},
    t: (k) => translate('en', k),
  };
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used inside LangProvider');
  return ctx;
}

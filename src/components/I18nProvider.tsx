import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Lang } from '../types/labtrack'
import { translate, type TKey } from '../data/labtrack/i18n'

const LANG_KEY = 'asl-lang-v1'

export interface I18nContextValue {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (key: TKey, vars?: Record<string, string | number>) => string
}

export const I18nContext = createContext<I18nContextValue | null>(null)

function loadLang(): Lang {
  const saved = localStorage.getItem(LANG_KEY)
  return saved === 'en' ? 'en' : 'sq'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(loadLang)

  useEffect(() => {
    localStorage.setItem(LANG_KEY, lang)
    document.documentElement.lang = lang
  }, [lang])

  const t = useCallback(
    (key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars),
    [lang],
  )

  const value = useMemo(() => ({ lang, setLang, t }), [lang, t])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

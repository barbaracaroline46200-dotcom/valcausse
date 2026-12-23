'use client'
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { type ChoixTheme, type Saison, THEME_STORAGE_KEY, resoudreTheme } from '@/lib/theme'

interface ThemeCtx {
  choix: ChoixTheme
  saison: Saison
  setChoix: (c: ChoixTheme) => void
}

const Ctx = createContext<ThemeCtx>({ choix: 'auto', saison: 'automne', setChoix: () => {} })

export function useTheme() {
  return useContext(Ctx)
}

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [choix, setChoixState] = useState<ChoixTheme>('auto')
  const saison = resoudreTheme(choix)

  useEffect(() => {
    const stored = localStorage.getItem(THEME_STORAGE_KEY) as ChoixTheme | null
    if (stored) setChoixState(stored)
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', saison)
  }, [saison])

  const setChoix = useCallback((c: ChoixTheme) => {
    setChoixState(c)
    try { localStorage.setItem(THEME_STORAGE_KEY, c) } catch {}
  }, [])

  return <Ctx.Provider value={{ choix, saison, setChoix }}>{children}</Ctx.Provider>
}

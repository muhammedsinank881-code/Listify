import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react'
import { ThemeContext } from './themeContext.js'

function getSystemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

function getInitialPreference() {
  try {
    const savedPreference = localStorage.getItem('listify-theme')
    if (savedPreference === 'dark' || savedPreference === 'light') {
      return savedPreference
    }
  } catch {
    // Keep the theme usable when browser storage is unavailable.
  }
  return 'system'
}

export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(getInitialPreference)
  const [systemTheme, setSystemTheme] = useState(getSystemTheme)
  const theme = preference === 'system' ? systemTheme : preference

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useLayoutEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const updateSystemTheme = (event) =>
      setSystemTheme(event.matches ? 'dark' : 'light')

    mediaQuery.addEventListener('change', updateSystemTheme)
    return () => mediaQuery.removeEventListener('change', updateSystemTheme)
  }, [])

  const toggleTheme = useCallback(() => {
    const nextPreference = theme === 'dark' ? 'light' : 'dark'
    setPreference(nextPreference)
    try {
      localStorage.setItem('listify-theme', nextPreference)
    } catch {
      // The in-memory preference still applies for this session.
    }
  }, [theme])

  const value = useMemo(
    () => ({ theme, preference, toggleTheme }),
    [preference, theme, toggleTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

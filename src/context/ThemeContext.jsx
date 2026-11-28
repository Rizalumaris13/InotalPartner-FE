import React, { createContext, useState, useEffect, useCallback, useMemo } from 'react'

export const THEME_STORAGE_KEY = 'inotal_theme'

export const ThemeContext = createContext({
  theme: 'light',
  isDark: false,
  toggleTheme: () => {},
  setTheme: () => {},
})

/**
 * Mendapatkan tema awal dari localStorage atau preferensi sistem browser
 */
function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'dark' || saved === 'light') {
      return saved
    }
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark'
    }
  } catch {
    // Fallback aman jika localStorage atau window tidak dapat diakses
  }
  return 'light'
}

/**
 * Menyinkronkan class "dark" pada elemen <html> dan menyimpan ke localStorage
 */
function applyThemeToDocument(theme) {
  try {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Abaikan error penyimpanan
  }
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme)

  // Terapkan perubahan tema ke elemen root dan localStorage
  useEffect(() => {
    applyThemeToDocument(theme)
  }, [theme])

  // Listener multi-tab sync: deteksi perubahan preferensi tema dari tab lain
  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === THEME_STORAGE_KEY) {
        const newTheme = event.newValue
        if (newTheme === 'dark' || newTheme === 'light') {
          setThemeState(newTheme)
        }
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  // Fungsi toggle tema bolak-balik antara light dan dark
  const toggleTheme = useCallback(() => {
    setThemeState((prevTheme) => (prevTheme === 'dark' ? 'light' : 'dark'))
  }, [])

  // Fungsi untuk set tema secara eksplisit
  const setTheme = useCallback((newTheme) => {
    if (newTheme === 'dark' || newTheme === 'light') {
      setThemeState(newTheme)
    }
  }, [])

  const contextValue = useMemo(() => ({
    theme,
    isDark: theme === 'dark',
    toggleTheme,
    setTheme,
  }), [theme, toggleTheme, setTheme])

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  )
}

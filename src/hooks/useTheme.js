import { useContext } from 'react'
import { ThemeContext } from '../context/ThemeContext'

/**
 * Custom hook untuk mengakses state dan aksi tema global
 * @returns {{ theme: 'light'|'dark', isDark: boolean, toggleTheme: () => void, setTheme: (theme: 'light'|'dark') => void }}
 */
export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

export default useTheme

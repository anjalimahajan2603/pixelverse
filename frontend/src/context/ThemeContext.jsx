import { createContext, useContext, useEffect, useMemo } from 'react'

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  useEffect(() => {
    document.documentElement.classList.add('dark')
    document.documentElement.dataset.theme = 'dark'
    try {
      localStorage.setItem('pv_theme', 'dark')
    } catch {
      // Ignore unavailable storage.
    }
  }, [])

  const value = useMemo(
    () => ({
      theme: 'dark',
      isDark: true,
      toggleTheme: () => {},
    }),
    [],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

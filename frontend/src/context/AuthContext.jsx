import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('pv_token'))
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(() => !localStorage.getItem('pv_token'))

  const clearSession = useCallback(() => {
    localStorage.removeItem('pv_token')
    setToken(null)
    setUser(null)
    setReady(true)
  }, [])

  useEffect(() => {
    window.addEventListener('pv:unauthorized', clearSession)
    return () => window.removeEventListener('pv:unauthorized', clearSession)
  }, [clearSession])

  useEffect(() => {
    if (!token) {
      setUser(null)
      setReady(true)
      return undefined
    }
    let cancelled = false
    setReady(false)
    api
      .get('/api/auth/me')
      .then(({ data }) => {
        if (!cancelled) setUser(data)
      })
      .catch(() => {
        if (!cancelled) clearSession()
      })
      .finally(() => {
        if (!cancelled) setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [token, clearSession])

  const login = useCallback(async (identifier, password) => {
    const { data } = await api.post('/api/auth/login', { identifier, password })
    localStorage.setItem('pv_token', data.token)
    setUser(data.user)
    setReady(true)
    setToken(data.token)
    return data.user
  }, [])

  const register = useCallback(async (username, email, password) => {
    const { data } = await api.post('/api/auth/register', { username, email, password })
    localStorage.setItem('pv_token', data.token)
    setUser(data.user)
    setReady(true)
    setToken(data.token)
    return data.user
  }, [])

  const updateUser = useCallback((nextUser) => {
    if (!nextUser) return
    setUser((current) => (current ? { ...current, ...nextUser } : nextUser))
  }, [])

  const logout = useCallback(() => {
    clearSession()
  }, [clearSession])

  const value = useMemo(
    () => ({
      token,
      user,
      ready,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout,
      updateUser,
    }),
    [token, user, ready, login, register, logout, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

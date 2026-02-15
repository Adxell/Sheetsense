import { useState, useEffect, useCallback, createContext, useContext } from 'react'
import { api } from '../services/api'

// ──────────────────────── Auth Context ────────────────────────

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('sheetsense_token')
    if (token) {
      api.getMe()
        .then(setUser)
        .catch(() => localStorage.removeItem('sheetsense_token'))
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const data = await api.login(email, password)
    localStorage.setItem('sheetsense_token', data.access_token)
    setUser(data.user)
    return data
  }, [])

  const register = useCallback(async (email, name, password) => {
    const data = await api.register(email, name, password)
    localStorage.setItem('sheetsense_token', data.access_token)
    setUser(data.user)
    return data
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('sheetsense_token')
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

// ──────────────────────── Theme Hook ────────────────────────

export function useTheme() {
  const [dark, setDark] = useState(() => {
    if (typeof window === 'undefined') return false
    const stored = localStorage.getItem('sheetsense_theme')
    if (stored) return stored === 'dark'
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })

  useEffect(() => {
    const root = document.documentElement
    if (dark) {
      root.classList.add('dark')
      localStorage.setItem('sheetsense_theme', 'dark')
    } else {
      root.classList.remove('dark')
      localStorage.setItem('sheetsense_theme', 'light')
    }
  }, [dark])

  return { dark, setDark, toggle: () => setDark(d => !d) }
}

// ──────────────────────── AI Settings Hook ────────────────────────

const defaultSettings = {
  provider: 'openai',
  model: 'gpt-4o-mini',
  apiKey: '',
}

export function useAISettings() {
  const [settings, setSettings] = useState(() => {
    try {
      return { ...defaultSettings, ...JSON.parse(localStorage.getItem('sheetsense_ai_settings') || '{}') }
    } catch {
      return defaultSettings
    }
  })

  const save = useCallback((newSettings) => {
    const merged = { ...settings, ...newSettings }
    setSettings(merged)
    localStorage.setItem('sheetsense_ai_settings', JSON.stringify(merged))
  }, [settings])

  return { settings, save }
}

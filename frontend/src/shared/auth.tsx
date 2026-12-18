import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, onTokenChange, tokenStore } from './api'
import { ApiError, type Usage, type User } from './types'

interface AuthState {
  /** null = guest: can check on the Free plan, but has no history. */
  user: User | null
  token: string | null
  /** Plan + checks used this month, for the user or the guest. */
  usage: Usage | null
  loading: boolean
  login(email: string, password: string): Promise<void>
  register(email: string, password: string): Promise<void>
  logout(): Promise<void>
  /** Reload user and usage (e.g. after a check, to update the counter). */
  refresh(): Promise<void>
}

const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [usage, setUsage] = useState<Usage | null>(null)
  const [loading, setLoading] = useState(true)

  const asGuest = useCallback(async () => {
    setToken(null)
    setUser(null)
    setUsage(await api.usage(null).catch(() => null))
  }, [])

  const refresh = useCallback(async () => {
    const t = await tokenStore.get()
    try {
      if (!t) return await asGuest()
      const u = await api.me(t)
      setToken(t)
      setUser(u)
      setUsage(u)
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        await tokenStore.clear()
        await asGuest()
      }
    } finally {
      setLoading(false)
    }
  }, [asGuest])

  useEffect(() => {
    void refresh()
    return onTokenChange(() => void refresh()) // logged in or out on the other side
  }, [refresh])

  const logout = useCallback(async () => {
    await tokenStore.clear()
    await asGuest()
  }, [asGuest])

  const accept = async ({ token, user }: { token: string; user: User }) => {
    await tokenStore.set(token)
    setToken(token)
    setUser(user)
    setUsage(user)
  }

  const value: AuthState = {
    user,
    token,
    usage,
    loading,
    logout,
    refresh,
    login: async (e, p) => accept(await api.login(e, p)),
    register: async (e, p) => accept(await api.register(e, p)),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth(): AuthState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth outside AuthProvider')
  return v
}

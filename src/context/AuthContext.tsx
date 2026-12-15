import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  authLogin,
  authLogout,
  authSignup,
  getCurrentUser,
  registerApiAuthCallbacks,
} from '../lib/api'
import {
  AUTH_STORAGE_KEY,
  clearStoredSession,
  loadStoredSession,
  saveStoredSession,
  toStoredSession,
  type StoredAuthSession,
} from '../lib/authStorage'
import type { LoginRequest, SignupRequest, UserPublic } from '../types/api'
import { AuthContext, type AuthModalMode } from './authContextDef'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredAuthSession | null>(() =>
    loadStoredSession()
  )
  const [isInitializing, setIsInitializing] = useState<boolean>(() =>
    Boolean(loadStoredSession())
  )
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode | null>(null)
  const [authModalReason, setAuthModalReason] = useState<string | null>(null)
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<string | null>(
    null
  )

  const navigate = useNavigate()
  const location = useLocation()
  const locationRef = useRef(location)
  useEffect(() => {
    locationRef.current = location
  }, [location])

  const openAuthModal = useCallback(
    (mode: AuthModalMode = 'login', reason?: string) => {
      setAuthModalMode(mode)
      setAuthModalReason(reason ?? null)
    },
    []
  )

  const closeAuthModal = useCallback(() => {
    setAuthModalMode(null)
    setAuthModalReason(null)
  }, [])

  const clearSessionExpiredNotice = useCallback(() => {
    setSessionExpiredNotice(null)
  }, [])

  // Wire API client token refresh + unrecoverable 401 redirect
  useEffect(() => {
    return registerApiAuthCallbacks({
      onSessionRefreshed: (nextSession) => {
        setSession(nextSession)
        setSessionExpiredNotice(null)
      },
      onAuthExpired: () => {
        setSession(null)
        setAuthModalMode(null)
        setSessionExpiredNotice('Your session expired. Please sign in again.')

        const current = locationRef.current
        if (current.pathname !== '/login' && current.pathname !== '/signup') {
          const from = `${current.pathname}${current.search}`
          navigate('/login', {
            replace: true,
            state: { from, expired: true },
          })
        }
      },
    })
  }, [navigate])

  // Validate stored session on mount (auto-refreshes once if access token expired)
  useEffect(() => {
    const stored = loadStoredSession()
    if (!stored) {
      return
    }

    let active = true
    getCurrentUser({ suppressAuthRedirect: true })
      .then((freshUser) => {
        if (!active) return
        const latest = loadStoredSession()
        if (latest) {
          const updated: StoredAuthSession = { ...latest, user: freshUser }
          saveStoredSession(updated)
          setSession(updated)
        }
      })
      .catch((err) => {
        if (!active) return
        const status =
          typeof err === 'object' && err !== null && 'status' in err
            ? (err as { status?: number }).status
            : undefined
        // Clear stored session only on auth rejection, keep cached user when offline
        if (status === 401 || status === 403) {
          clearStoredSession()
          setSession(null)
        }
      })
      .finally(() => {
        if (active) setIsInitializing(false)
      })

    return () => {
      active = false
    }
  }, [])

  // Keep multiple browser tabs synchronized
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== AUTH_STORAGE_KEY) return
      setSession(loadStoredSession())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const login = useCallback(async (payload: LoginRequest): Promise<UserPublic> => {
    const res = await authLogin(payload)
    const stored = toStoredSession(res)
    saveStoredSession(stored)
    setSession(stored)
    setSessionExpiredNotice(null)
    setAuthModalMode(null)
    setAuthModalReason(null)
    return stored.user
  }, [])

  const signup = useCallback(
    async (payload: SignupRequest): Promise<UserPublic> => {
      const res = await authSignup(payload)
      const stored = toStoredSession(res)
      saveStoredSession(stored)
      setSession(stored)
      setSessionExpiredNotice(null)
      setAuthModalMode(null)
      setAuthModalReason(null)
      return stored.user
    },
    []
  )

  const logout = useCallback(async (options?: { allSessions?: boolean }) => {
    const current = loadStoredSession()
    clearStoredSession()
    setSession(null)
    setSessionExpiredNotice(null)
    if (current?.refreshToken) {
      await authLogout({
        refresh_token: current.refreshToken,
        all_sessions: Boolean(options?.allSessions),
      }).catch(() => undefined)
    }
  }, [])

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.user && session?.accessToken),
      isInitializing,
      authModalMode,
      authModalReason,
      sessionExpiredNotice,
      login,
      signup,
      logout,
      openAuthModal,
      closeAuthModal,
      clearSessionExpiredNotice,
    }),
    [
      session,
      isInitializing,
      authModalMode,
      authModalReason,
      sessionExpiredNotice,
      login,
      signup,
      logout,
      openAuthModal,
      closeAuthModal,
      clearSessionExpiredNotice,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

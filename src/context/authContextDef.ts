import { createContext, useContext } from 'react'
import type { LoginRequest, SignupRequest, UserPublic } from '../types/api'

export type AuthModalMode = 'login' | 'signup'

export interface AuthContextValue {
  user: UserPublic | null
  isAuthenticated: boolean
  isInitializing: boolean
  authModalMode: AuthModalMode | null
  authModalReason: string | null
  sessionExpiredNotice: string | null
  login: (payload: LoginRequest) => Promise<UserPublic>
  signup: (payload: SignupRequest) => Promise<UserPublic>
  logout: (options?: { allSessions?: boolean }) => Promise<void>
  openAuthModal: (mode?: AuthModalMode, reason?: string) => void
  closeAuthModal: () => void
  clearSessionExpiredNotice: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}

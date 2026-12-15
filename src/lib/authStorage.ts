import type { AuthResponse, UserPublic } from '../types/api'

export const AUTH_STORAGE_KEY = 'ilectronic.auth.session.v1'

export interface StoredAuthSession {
  user: UserPublic
  accessToken: string
  refreshToken: string
  expiresAt: number
}

export function toStoredSession(res: AuthResponse): StoredAuthSession {
  const expiresInMs = Math.max(30, res.expires_in || 900) * 1000
  return {
    user: res.user,
    accessToken: res.access_token,
    refreshToken: res.refresh_token,
    expiresAt: Date.now() + expiresInMs,
  }
}

export function loadStoredSession(): StoredAuthSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredAuthSession>
    if (
      !parsed ||
      typeof parsed.accessToken !== 'string' ||
      typeof parsed.refreshToken !== 'string' ||
      !parsed.user ||
      typeof parsed.user.id !== 'string' ||
      typeof parsed.user.email !== 'string'
    ) {
      return null
    }
    return {
      user: {
        id: parsed.user.id,
        email: parsed.user.email,
        display_name: parsed.user.display_name ?? '',
        role: parsed.user.role === 'admin' ? 'admin' : 'user',
        created_at: parsed.user.created_at ?? '',
      },
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
      expiresAt: typeof parsed.expiresAt === 'number' ? parsed.expiresAt : 0,
    }
  } catch {
    return null
  }
}

export function saveStoredSession(session: StoredAuthSession): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
  } catch {
    // ignore storage quota errors
  }
}

export function clearStoredSession(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY)
  } catch {
    // ignore storage errors
  }
}

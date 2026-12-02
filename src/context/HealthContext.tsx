import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getHealth } from '../lib/api'
import type { HealthResponse } from '../types/api'
import { HealthContext } from './healthContextDef'

export function HealthProvider({ children }: { children: ReactNode }) {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [isOnline, setIsOnline] = useState(false)
  const [isChecking, setIsChecking] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refreshHealth = useCallback(async () => {
    setIsChecking(true)
    try {
      const data = await getHealth()
      setHealth(data)
      setIsOnline(true)
      setError(null)
    } catch (err) {
      setHealth(null)
      setIsOnline(false)
      setError(err instanceof Error ? err.message : 'Backend unreachable')
    } finally {
      setIsChecking(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    const probe = async () => {
      try {
        const data = await getHealth()
        if (!active) return
        setHealth(data)
        setIsOnline(true)
        setError(null)
      } catch (err) {
        if (!active) return
        setHealth(null)
        setIsOnline(false)
        setError(err instanceof Error ? err.message : 'Backend unreachable')
      } finally {
        if (active) setIsChecking(false)
      }
    }

    probe()
    const interval = window.setInterval(probe, 30000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [])

  const value = useMemo(
    () => ({ health, isOnline, isChecking, error, refreshHealth }),
    [health, isOnline, isChecking, error, refreshHealth]
  )

  return (
    <HealthContext.Provider value={value}>{children}</HealthContext.Provider>
  )
}

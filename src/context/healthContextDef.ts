import { createContext, useContext } from 'react'
import type { HealthResponse } from '../types/api'

export interface HealthContextValue {
  health: HealthResponse | null
  isOnline: boolean
  isChecking: boolean
  error: string | null
  refreshHealth: () => Promise<void>
}

export const HealthContext = createContext<HealthContextValue>({
  health: null,
  isOnline: false,
  isChecking: true,
  error: null,
  refreshHealth: async () => {},
})

export function useHealth() {
  return useContext(HealthContext)
}

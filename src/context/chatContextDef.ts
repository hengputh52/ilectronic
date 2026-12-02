import { createContext, useContext } from 'react'
import type { Product } from '../types/api'

export interface AdvisorMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  grounded?: boolean
  retrieved_products?: Product[]
  latency_ms?: number
  timestamp: string
}

export interface ChatContextValue {
  messages: AdvisorMessage[]
  isSending: boolean
  error: string | null
  isDrawerOpen: boolean
  draftInput: string
  setDraftInput: (value: string) => void
  openDrawer: (prefillPrompt?: string) => void
  closeDrawer: () => void
  sendMessage: (query: string) => Promise<void>
  clearSession: () => void
  seedFromInlineRag: (payload: {
    query: string
    answer: string
    retrieved_products: Product[]
    grounded?: boolean
    latency_ms?: number
  }) => void
}

export const ChatContext = createContext<ChatContextValue | null>(null)

export function useChat() {
  const ctx = useContext(ChatContext)
  if (!ctx) {
    throw new Error('useChat must be used inside ChatProvider')
  }
  return ctx
}

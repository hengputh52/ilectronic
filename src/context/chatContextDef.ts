import { createContext, useContext } from 'react'
import type { ConversationSummary, Product } from '../types/api'

export interface AdvisorMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  grounded?: boolean
  used_fallback?: boolean
  provider?: string | null
  retrieved_products?: Product[]
  latency_ms?: number
  timestamp: string
  isStreaming?: boolean
}

export interface ChatContextValue {
  messages: AdvisorMessage[]
  isSending: boolean
  error: string | null
  isDrawerOpen: boolean
  draftInput: string
  conversations: ConversationSummary[]
  activeConversationId: string | null
  activeConversationTitle: string | null
  isLoadingConversations: boolean
  isLoadingConversation: boolean
  conversationsError: string | null
  setDraftInput: (value: string) => void
  openDrawer: (prefillPrompt?: string) => void
  closeDrawer: () => void
  sendMessage: (query: string) => Promise<void>
  stopStreaming: () => void
  clearSession: () => void
  startNewConversation: () => void
  refreshConversations: () => Promise<void>
  selectConversation: (conversationId: string) => Promise<void>
  renameConversationItem: (conversationId: string, title: string) => Promise<void>
  deleteConversationItem: (conversationId: string) => Promise<void>
  seedFromInlineRag: (payload: {
    query: string
    answer: string
    retrieved_products: Product[]
    grounded?: boolean
    latency_ms?: number
    conversation_id?: string | null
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

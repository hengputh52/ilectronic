import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { chatAdvisor } from '../lib/api'
import type { ChatHistoryMessage, Product } from '../types/api'
import { ChatContext, type AdvisorMessage } from './chatContextDef'

function makeId() {
  return `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function nowStamp() {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<AdvisorMessage[]>([])
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [draftInput, setDraftInput] = useState('')

  const openDrawer = useCallback((prefillPrompt?: string) => {
    if (prefillPrompt) {
      setDraftInput(prefillPrompt)
    }
    setIsDrawerOpen(true)
  }, [])

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false)
  }, [])

  const clearSession = useCallback(() => {
    setMessages([])
    setError(null)
    setDraftInput('')
  }, [])

  const seedFromInlineRag = useCallback(
    (payload: {
      query: string
      answer: string
      retrieved_products: Product[]
      grounded?: boolean
      latency_ms?: number
    }) => {
      const stamp = nowStamp()
      setMessages((prev) => {
        const alreadyExists =
          prev.length >= 2 &&
          prev[prev.length - 2]?.content === payload.query &&
          prev[prev.length - 1]?.content === payload.answer
        if (alreadyExists) return prev
        return [
          ...prev,
          {
            id: makeId(),
            role: 'user',
            content: payload.query,
            timestamp: stamp,
          },
          {
            id: makeId(),
            role: 'assistant',
            content: payload.answer,
            grounded: payload.grounded,
            retrieved_products: payload.retrieved_products,
            latency_ms: payload.latency_ms,
            timestamp: stamp,
          },
        ]
      })
    },
    []
  )

  const sendMessage = useCallback(
    async (rawQuery: string) => {
      const query = rawQuery.trim()
      if (!query || isSending) return

      setError(null)
      const userMsg: AdvisorMessage = {
        id: makeId(),
        role: 'user',
        content: query,
        timestamp: nowStamp(),
      }

      const history: ChatHistoryMessage[] = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }))

      setMessages((prev) => [...prev, userMsg])
      setDraftInput('')
      setIsSending(true)

      try {
        const res = await chatAdvisor({
          query,
          history,
          top_k: 5,
        })

        const assistantMsg: AdvisorMessage = {
          id: makeId(),
          role: 'assistant',
          content: res.answer,
          grounded: res.grounded,
          retrieved_products: res.retrieved_products,
          latency_ms: res.latency_ms,
          timestamp: nowStamp(),
        }
        setMessages((prev) => [...prev, assistantMsg])
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to reach AI Assistant.'
        )
      } finally {
        setIsSending(false)
      }
    },
    [isSending, messages]
  )

  const value = useMemo(
    () => ({
      messages,
      isSending,
      error,
      isDrawerOpen,
      draftInput,
      setDraftInput,
      openDrawer,
      closeDrawer,
      sendMessage,
      clearSession,
      seedFromInlineRag,
    }),
    [
      messages,
      isSending,
      error,
      isDrawerOpen,
      draftInput,
      openDrawer,
      closeDrawer,
      sendMessage,
      clearSession,
      seedFromInlineRag,
    ]
  )

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}

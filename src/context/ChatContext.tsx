import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  chatAdvisor,
  deleteConversation,
  getConversationById,
  getConversations,
  renameConversation,
  streamChatAdvisor,
} from '../lib/api'
import { formatMessageTimestamp } from '../lib/format'
import type {
  ChatHistoryMessage,
  ConversationSummary,
  Product,
} from '../types/api'
import { useAuth } from './authContextDef'
import { ChatContext, type AdvisorMessage } from './chatContextDef'

function makeId() {
  return `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function nowStamp() {
  return formatMessageTimestamp()
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, user } = useAuth()

  const [messages, setMessages] = useState<AdvisorMessage[]>([])
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [draftInput, setDraftInput] = useState('')

  const [conversations, setConversations] = useState<ConversationSummary[]>([])
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    null
  )
  const [activeConversationTitle, setActiveConversationTitle] = useState<
    string | null
  >(null)
  const [isLoadingConversations, setIsLoadingConversations] = useState(false)
  const [isLoadingConversation, setIsLoadingConversation] = useState(false)
  const [conversationsError, setConversationsError] = useState<string | null>(null)

  const streamAbortRef = useRef<AbortController | null>(null)
  const wasAuthenticatedRef = useRef(isAuthenticated)

  const stopStreaming = useCallback(() => {
    if (streamAbortRef.current) {
      streamAbortRef.current.abort()
      streamAbortRef.current = null
    }
  }, [])

  const refreshConversations = useCallback(async () => {
    if (!isAuthenticated) {
      setConversations([])
      setConversationsError(null)
      return
    }

    setIsLoadingConversations(true)
    setConversationsError(null)
    try {
      const res = await getConversations({ limit: 50, offset: 0 })
      setConversations(res.items)
    } catch (err) {
      setConversationsError(
        err instanceof Error ? err.message : 'Unable to load conversations.'
      )
    } finally {
      setIsLoadingConversations(false)
    }
  }, [isAuthenticated])

  // Load conversations on login; reset session cleanly on logout / user switch
  useEffect(() => {
    if (!isAuthenticated) {
      stopStreaming()
      const timer = window.setTimeout(() => {
        setConversations([])
        setConversationsError(null)
        setActiveConversationId(null)
        setActiveConversationTitle(null)
        if (wasAuthenticatedRef.current) {
          setMessages([])
          setError(null)
        }
        wasAuthenticatedRef.current = false
      }, 0)
      return () => window.clearTimeout(timer)
    }

    wasAuthenticatedRef.current = true
    let active = true
    const timer = window.setTimeout(() => {
      if (!active) return
      setIsLoadingConversations(true)
      setConversationsError(null)
      getConversations({ limit: 50, offset: 0 })
        .then((res) => {
          if (active) setConversations(res.items)
        })
        .catch((err) => {
          if (active) {
            setConversationsError(
              err instanceof Error
                ? err.message
                : 'Unable to load conversations.'
            )
          }
        })
        .finally(() => {
          if (active) setIsLoadingConversations(false)
        })
    }, 0)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [isAuthenticated, user?.id, stopStreaming])

  const openDrawer = useCallback((prefillPrompt?: string) => {
    if (prefillPrompt) {
      setDraftInput(prefillPrompt)
    }
    setIsDrawerOpen(true)
  }, [])

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false)
  }, [])

  const startNewConversation = useCallback(() => {
    stopStreaming()
    setActiveConversationId(null)
    setActiveConversationTitle(null)
    setMessages([])
    setError(null)
    setDraftInput('')
    setIsSending(false)
  }, [stopStreaming])

  const selectConversation = useCallback(
    async (conversationId: string) => {
      stopStreaming()
      setError(null)
      setIsSending(false)
      setIsLoadingConversation(true)
      setActiveConversationId(conversationId)

      const matched = conversations.find((c) => c.id === conversationId)
      if (matched) {
        setActiveConversationTitle(matched.title)
      }

      try {
        const detail = await getConversationById(conversationId)
        setActiveConversationId(detail.id)
        setActiveConversationTitle(detail.title)
        const loadedMessages: AdvisorMessage[] = detail.messages.map((m) => ({
          id: `srv-${m.id}`,
          role: m.role,
          content: m.content,
          grounded:
            m.role === 'assistant' && m.grounded !== null
              ? m.grounded
              : undefined,
          retrieved_products: m.retrieved_products,
          timestamp: formatMessageTimestamp(m.created_at),
        }))
        setMessages(loadedMessages)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load this conversation.'
        )
      } finally {
        setIsLoadingConversation(false)
      }
    },
    [conversations, stopStreaming]
  )

  const renameConversationItem = useCallback(
    async (conversationId: string, title: string) => {
      const trimmed = title.trim()
      if (!trimmed) return
      const updated = await renameConversation(conversationId, { title: trimmed })
      setConversations((prev) =>
        prev.map((c) => (c.id === conversationId ? { ...c, ...updated } : c))
      )
      if (activeConversationId === conversationId) {
        setActiveConversationTitle(updated.title)
      }
    },
    [activeConversationId]
  )

  const deleteConversationItem = useCallback(
    async (conversationId: string) => {
      await deleteConversation(conversationId)
      setConversations((prev) => prev.filter((c) => c.id !== conversationId))
      if (activeConversationId === conversationId) {
        startNewConversation()
      }
    },
    [activeConversationId, startNewConversation]
  )

  const seedFromInlineRag = useCallback(
    (payload: {
      query: string
      answer: string
      retrieved_products: Product[]
      grounded?: boolean
      latency_ms?: number
      conversation_id?: string | null
    }) => {
      const stamp = nowStamp()
      const switchingToNewServerConv =
        Boolean(payload.conversation_id) &&
        payload.conversation_id !== activeConversationId

      if (payload.conversation_id) {
        setActiveConversationId(payload.conversation_id)
        setActiveConversationTitle(payload.query)
        if (isAuthenticated) {
          refreshConversations()
        }
      }
      setMessages((prev) => {
        const base = switchingToNewServerConv ? [] : prev
        const alreadyExists =
          base.length >= 2 &&
          base[base.length - 2]?.content === payload.query &&
          base[base.length - 1]?.content === payload.answer
        if (alreadyExists) return base
        return [
          ...base,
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
    [activeConversationId, isAuthenticated, refreshConversations]
  )

  const sendMessage = useCallback(
    async (rawQuery: string) => {
      const query = rawQuery.trim()
      if (!query || isSending) return

      setError(null)
      const stamp = nowStamp()
      const userMsg: AdvisorMessage = {
        id: makeId(),
        role: 'user',
        content: query,
        timestamp: stamp,
      }
      const assistantId = makeId()
      const placeholderAssistant: AdvisorMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        retrieved_products: [],
        timestamp: stamp,
        isStreaming: true,
      }

      const history: ChatHistoryMessage[] = messages
        .filter((m) => !m.isStreaming && m.content.trim().length > 0)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }))

      setMessages((prev) => [...prev, userMsg, placeholderAssistant])
      setDraftInput('')
      setIsSending(true)

      const controller = new AbortController()
      streamAbortRef.current = controller

      let streamedConversationId = activeConversationId
      let receivedAnyToken = false

      try {
        const res = await streamChatAdvisor(
          {
            query,
            history,
            top_k: 5,
            conversation_id: activeConversationId ?? undefined,
          },
          {
            onSources: ({ retrieved_products, conversation_id }) => {
              if (conversation_id) {
                streamedConversationId = conversation_id
                setActiveConversationId(conversation_id)
              }
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, retrieved_products } : m
                )
              )
            },
            onFallback: () => {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: '', used_fallback: true, provider: 'fallback' }
                    : m
                )
              )
            },
            onToken: (token) => {
              receivedAnyToken = true
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: `${m.content}${token}` }
                    : m
                )
              )
            },
            onDone: (finalRes) => {
              if (finalRes.conversation_id) {
                streamedConversationId = finalRes.conversation_id
                setActiveConversationId(finalRes.conversation_id)
              }
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        content: finalRes.answer || m.content,
                        grounded: finalRes.grounded,
                        used_fallback: finalRes.used_fallback,
                        provider: finalRes.provider,
                        retrieved_products: Array.isArray(finalRes.retrieved_products)
                          ? finalRes.retrieved_products
                          : m.retrieved_products,
                        latency_ms: finalRes.latency_ms,
                        timestamp: nowStamp(),
                        isStreaming: false,
                      }
                    : m
                )
              )
            },
          },
          controller.signal
        )

        if (res.conversation_id) {
          streamedConversationId = res.conversation_id
          setActiveConversationId(res.conversation_id)
        }

        if (isAuthenticated) {
          await refreshConversations()
          if (streamedConversationId && !activeConversationTitle) {
            setActiveConversationTitle(query)
          }
        }
      } catch (err) {
        const wasAborted = controller.signal.aborted
        if (wasAborted) {
          setMessages((prev) =>
            prev
              .map((m) =>
                m.id === assistantId ? { ...m, isStreaming: false } : m
              )
              .filter(
                (m) =>
                  m.id !== assistantId ||
                  m.content.trim().length > 0 ||
                  (m.retrieved_products?.length ?? 0) > 0
              )
          )
        } else {
          // Graceful fallback to non-streaming /chat only if stream endpoint unavailable (404/405)
          const status =
            typeof err === 'object' && err !== null && 'status' in err
              ? (err as { status?: number }).status
              : undefined

          if (!receivedAnyToken && (status === 404 || status === 405)) {
            try {
              const fallbackRes = await chatAdvisor({
                query,
                history,
                top_k: 5,
                conversation_id: activeConversationId ?? undefined,
              })
              if (fallbackRes.conversation_id) {
                setActiveConversationId(fallbackRes.conversation_id)
              }
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        content: fallbackRes.answer,
                        grounded: fallbackRes.grounded,
                        used_fallback: fallbackRes.used_fallback,
                        provider: fallbackRes.provider,
                        retrieved_products: fallbackRes.retrieved_products,
                        latency_ms: fallbackRes.latency_ms,
                        timestamp: nowStamp(),
                        isStreaming: false,
                      }
                    : m
                )
              )
              if (isAuthenticated) {
                await refreshConversations()
              }
              return
            } catch (fallbackErr) {
              setMessages((prev) => prev.filter((m) => m.id !== assistantId))
              setError(
                fallbackErr instanceof Error
                  ? fallbackErr.message
                  : 'Failed to reach AI Assistant.'
              )
              return
            }
          }

          setMessages((prev) =>
            prev
              .map((m) =>
                m.id === assistantId ? { ...m, isStreaming: false } : m
              )
              .filter((m) => m.id !== assistantId || m.content.trim().length > 0)
          )
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to reach AI Assistant.'
          )
        }
      } finally {
        if (streamAbortRef.current === controller) {
          streamAbortRef.current = null
        }
        setIsSending(false)
      }
    },
    [
      activeConversationId,
      activeConversationTitle,
      isAuthenticated,
      isSending,
      messages,
      refreshConversations,
    ]
  )

  const resolvedActiveTitle = useMemo(() => {
    if (!activeConversationId) return activeConversationTitle
    const match = conversations.find((c) => c.id === activeConversationId)
    return match?.title || activeConversationTitle
  }, [activeConversationId, activeConversationTitle, conversations])

  const value = useMemo(
    () => ({
      messages,
      isSending,
      error,
      isDrawerOpen,
      draftInput,
      conversations,
      activeConversationId,
      activeConversationTitle: resolvedActiveTitle,
      isLoadingConversations,
      isLoadingConversation,
      conversationsError,
      setDraftInput,
      openDrawer,
      closeDrawer,
      sendMessage,
      stopStreaming,
      clearSession: startNewConversation,
      startNewConversation,
      refreshConversations,
      selectConversation,
      renameConversationItem,
      deleteConversationItem,
      seedFromInlineRag,
    }),
    [
      messages,
      isSending,
      error,
      isDrawerOpen,
      draftInput,
      conversations,
      activeConversationId,
      resolvedActiveTitle,
      isLoadingConversations,
      isLoadingConversation,
      conversationsError,
      openDrawer,
      closeDrawer,
      sendMessage,
      stopStreaming,
      startNewConversation,
      refreshConversations,
      selectConversation,
      renameConversationItem,
      deleteConversationItem,
      seedFromInlineRag,
    ]
  )

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}

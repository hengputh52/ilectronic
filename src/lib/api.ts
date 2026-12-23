import {
  clearStoredSession,
  loadStoredSession,
  saveStoredSession,
  toStoredSession,
  type StoredAuthSession,
} from './authStorage'
import { encodeProductId } from './format'
import type {
  AnalyticsResponse,
  AuthResponse,
  CategoryFacet,
  ChatMessageItem,
  ChatRequest,
  ChatResponse,
  ChatStreamCallbacks,
  ClassifyRequest,
  ClassifyResponse,
  ClearHistoryResponse,
  ConversationCreateRequest,
  ConversationDetail,
  ConversationListResponse,
  ConversationRenameRequest,
  ConversationSummary,
  FeedbackRequest,
  FeedbackResponse,
  HealthResponse,
  IntentLabel,
  LatestSearchResponse,
  LoginRequest,
  LogoutRequest,
  ModelInfoResponse,
  Product,
  ProductListParams,
  ProductListResponse,
  ProductSearchResult,
  QueryRequest,
  QueryResponse,
  RetrievalMethod,
  SearchHistoryItem,
  SearchHistoryListResponse,
  SearchRequest,
  SearchResponse,
  SignupRequest,
  UserPublic,
} from '../types/api'

const RAW_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1'

export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '')

export class ApiError extends Error {
  status?: number
  isOffline: boolean
  detail?: string

  constructor(
    message: string,
    options?: { status?: number; isOffline?: boolean; detail?: string }
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = options?.status
    this.isOffline = Boolean(options?.isOffline)
    this.detail = options?.detail
  }
}

/* ─── Auth Token Bridge & Single-Flight 401 Refresh ─── */

interface AuthCallbacks {
  onSessionRefreshed?: (session: StoredAuthSession) => void
  onAuthExpired?: () => void
}

let authCallbacks: AuthCallbacks = {}
let inFlightRefresh: Promise<StoredAuthSession | null> | null = null

export function registerApiAuthCallbacks(callbacks: AuthCallbacks): () => void {
  authCallbacks = callbacks
  return () => {
    if (authCallbacks === callbacks) {
      authCallbacks = {}
    }
  }
}

function getStoredAccessToken(): string | null {
  return loadStoredSession()?.accessToken ?? null
}

function getStoredRefreshToken(): string | null {
  return loadStoredSession()?.refreshToken ?? null
}

async function refreshSessionOnce(): Promise<StoredAuthSession | null> {
  if (inFlightRefresh) {
    return inFlightRefresh
  }

  const refreshToken = getStoredRefreshToken()
  if (!refreshToken) {
    return null
  }

  inFlightRefresh = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      })

      if (!res.ok) {
        return null
      }

      const data = (await res.json()) as AuthResponse
      const nextSession = toStoredSession(data)
      saveStoredSession(nextSession)
      authCallbacks.onSessionRefreshed?.(nextSession)
      return nextSession
    } catch {
      return null
    } finally {
      inFlightRefresh = null
    }
  })()

  return inFlightRefresh
}

function handleExpiredAuth() {
  clearStoredSession()
  authCallbacks.onAuthExpired?.()
}

async function extractErrorDetail(res: Response): Promise<string> {
  let detail = res.statusText || `HTTP ${res.status}`
  try {
    const errBody = (await res.json()) as {
      detail?: string | Array<{ loc?: Array<string | number>; msg?: string }>
      message?: string
    }
    if (typeof errBody.detail === 'string' && errBody.detail.trim()) {
      detail = errBody.detail
    } else if (Array.isArray(errBody.detail) && errBody.detail.length > 0) {
      detail = errBody.detail
        .map((item) => {
          const field = Array.isArray(item.loc)
            ? item.loc[item.loc.length - 1]
            : undefined
          const msg = item.msg || 'Invalid value'
          return field && field !== 'body' ? `${String(field)}: ${msg}` : msg
        })
        .join('; ')
    } else if (typeof errBody.message === 'string' && errBody.message.trim()) {
      detail = errBody.message
    }
  } catch {
    // ignore JSON parse errors on error response
  }
  return detail
}

interface ExtendedRequestInit extends RequestInit {
  timeoutMs?: number
  skipAuth?: boolean
  requireAuth?: boolean
  suppressAuthRedirect?: boolean
}

function buildHeaders(
  baseHeaders: HeadersInit | undefined,
  accessToken: string | null,
  skipAuth: boolean,
  extra?: Record<string, string>
): Headers {
  const headers = new Headers(baseHeaders)
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      headers.set(k, v)
    }
  }
  if (!skipAuth && accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`)
  }
  return headers
}

async function fetchWithAuthRetry(
  path: string,
  options: ExtendedRequestInit & { extraHeaders?: Record<string, string> }
): Promise<Response> {
  const {
    timeoutMs = 15000,
    skipAuth = false,
    requireAuth = false,
    suppressAuthRedirect = false,
    extraHeaders,
    ...fetchInit
  } = options

  const attempt = async (accessToken: string | null): Promise<Response> => {
    const controller = new AbortController()
    const timer = timeoutMs > 0 ? setTimeout(() => controller.abort(), timeoutMs) : null

    const onExternalAbort = () => controller.abort()
    if (fetchInit.signal) {
      if (fetchInit.signal.aborted) {
        controller.abort()
      } else {
        fetchInit.signal.addEventListener('abort', onExternalAbort, { once: true })
      }
    }

    try {
      const headers = buildHeaders(
        fetchInit.headers,
        accessToken,
        skipAuth,
        extraHeaders
      )
      return await fetch(`${API_BASE_URL}${path}`, {
        ...fetchInit,
        signal: controller.signal,
        headers,
      })
    } finally {
      if (timer) clearTimeout(timer)
      if (fetchInit.signal) {
        fetchInit.signal.removeEventListener('abort', onExternalAbort)
      }
    }
  }

  const initialToken = skipAuth ? null : getStoredAccessToken()
  let res = await attempt(initialToken)

  if (res.status === 401 && !skipAuth) {
    const hadSession = Boolean(initialToken || getStoredRefreshToken())
    if (getStoredRefreshToken()) {
      const refreshed = await refreshSessionOnce()
      if (refreshed?.accessToken) {
        res = await attempt(refreshed.accessToken)
      }
    }

    if (res.status === 401 && !suppressAuthRedirect && (hadSession || requireAuth)) {
      handleExpiredAuth()
    }
  }

  return res
}

async function requestJson<T>(
  path: string,
  init?: ExtendedRequestInit
): Promise<T> {
  try {
    const res = await fetchWithAuthRetry(path, init ?? {})

    if (!res.ok) {
      const detail = await extractErrorDetail(res)
      throw new ApiError(detail, {
        status: res.status,
        detail,
      })
    }

    if (res.status === 204) {
      return undefined as T
    }

    const text = await res.text()
    if (!text) {
      return undefined as T
    }
    return JSON.parse(text) as T
  } catch (err) {
    if (err instanceof ApiError) {
      throw err
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Request timed out or was cancelled.', { isOffline: false })
    }
    throw new ApiError(
      `Unable to reach the ilectronic ML backend at ${API_BASE_URL}. Verify the FastAPI server is running.`,
      { isOffline: true }
    )
  }
}

function normalizeIntent(raw: unknown): IntentLabel {
  const str = String(raw ?? 'search').toLowerCase()
  return str === 'info' || str === 'rag' || str === 'advisory' ? 'info' : 'search'
}

function normalizeMethod(raw: unknown): RetrievalMethod | null {
  const str = String(raw ?? '').toLowerCase()
  if (str === 'hybrid' || str === 'bm25' || str === 'tfidf' || str === 'dense') {
    return str
  }
  return null
}

function normalizeProduct(raw: Record<string, unknown>): ProductSearchResult {
  const productId = String(
    raw.product_id ?? raw.id ?? raw.asin ?? raw.sku ?? 'unknown'
  )
  const priceVal =
    typeof raw.price === 'number'
      ? raw.price
      : typeof raw.price === 'string' && raw.price.trim() !== ''
        ? Number(raw.price.replace(/[^0-9.-]/g, ''))
        : null
  const ratingVal =
    typeof raw.rating === 'number'
      ? raw.rating
      : typeof raw.rating === 'string' && raw.rating.trim() !== ''
        ? Number(raw.rating)
        : null
  const scoreVal =
    typeof raw.score === 'number'
      ? raw.score
      : typeof raw.relevance_score === 'number'
        ? raw.relevance_score
        : null

  return {
    product_id: productId,
    title: String(raw.title ?? raw.name ?? 'Untitled Device'),
    brand: raw.brand != null ? String(raw.brand) : null,
    category: raw.category != null ? String(raw.category) : null,
    price: priceVal !== null && !Number.isNaN(priceVal) ? priceVal : null,
    rating: ratingVal !== null && !Number.isNaN(ratingVal) ? ratingVal : null,
    review_count: typeof raw.review_count === 'number' ? raw.review_count : null,
    description: raw.description != null ? String(raw.description) : null,
    image_url:
      raw.image_url != null
        ? String(raw.image_url)
        : raw.image != null
          ? String(raw.image)
          : null,
    source_url: raw.source_url != null ? String(raw.source_url) : null,
    specs:
      raw.specs && typeof raw.specs === 'object' && !Array.isArray(raw.specs)
        ? (raw.specs as Record<string, string | number | boolean | null>)
        : null,
    score: scoreVal,
    relevance_score: scoreVal,
    rank: typeof raw.rank === 'number' ? raw.rank : null,
  }
}

function normalizeSearchHistoryItem(
  raw: Record<string, unknown>
): SearchHistoryItem {
  return {
    id: Number(raw.id),
    query: String(raw.query ?? ''),
    intent: raw.intent != null ? String(raw.intent) : null,
    route: raw.route != null ? String(raw.route) : null,
    method: normalizeMethod(raw.method),
    category: raw.category != null && String(raw.category).trim() ? String(raw.category) : null,
    max_price:
      typeof raw.max_price === 'number' && !Number.isNaN(raw.max_price)
        ? raw.max_price
        : null,
    result_count: typeof raw.result_count === 'number' ? raw.result_count : 0,
    conversation_id:
      typeof raw.conversation_id === 'string' ? raw.conversation_id : null,
    created_at: String(raw.created_at ?? ''),
  }
}

/* ─── Auth Endpoints ─── */

export async function authSignup(payload: SignupRequest): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
    timeoutMs: 12000,
  })
}

export async function authLogin(payload: LoginRequest): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
    timeoutMs: 12000,
  })
}

export async function authRefresh(refreshToken: string): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refresh_token: refreshToken }),
    skipAuth: true,
    timeoutMs: 10000,
  })
}

export async function authLogout(payload?: LogoutRequest): Promise<void> {
  await requestJson<void>('/auth/logout', {
    method: 'POST',
    body: JSON.stringify(payload ?? {}),
    suppressAuthRedirect: true,
    timeoutMs: 8000,
  })
}

export async function getCurrentUser(options?: {
  suppressAuthRedirect?: boolean
}): Promise<UserPublic> {
  return requestJson<UserPublic>('/auth/me', {
    requireAuth: true,
    suppressAuthRedirect: options?.suppressAuthRedirect,
    timeoutMs: 8000,
  })
}

/* ─── Conversations Endpoints ─── */

export async function getConversations(params?: {
  limit?: number
  offset?: number
}): Promise<ConversationListResponse> {
  const qs = new URLSearchParams()
  if (params?.limit != null) qs.set('limit', String(params.limit))
  if (params?.offset != null) qs.set('offset', String(params.offset))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  const data = await requestJson<ConversationListResponse>(`/conversations${suffix}`, {
    requireAuth: true,
    timeoutMs: 10000,
  })
  return {
    total: typeof data.total === 'number' ? data.total : data.items?.length ?? 0,
    items: Array.isArray(data.items) ? data.items : [],
  }
}

export async function createConversation(
  payload?: ConversationCreateRequest
): Promise<ConversationSummary> {
  return requestJson<ConversationSummary>('/conversations', {
    method: 'POST',
    body: JSON.stringify(payload ?? {}),
    requireAuth: true,
    timeoutMs: 10000,
  })
}

export async function getConversationById(
  conversationId: string
): Promise<ConversationDetail> {
  const data = await requestJson<Record<string, unknown>>(
    `/conversations/${encodeURIComponent(conversationId)}`,
    {
      requireAuth: true,
      timeoutMs: 12000,
    }
  )

  const rawMessages = Array.isArray(data.messages) ? data.messages : []
  const messages: ChatMessageItem[] = rawMessages.map((entry) => {
    const m = entry as Record<string, unknown>
    const rawCited = Array.isArray(m.retrieved_products) ? m.retrieved_products : []
    return {
      id: Number(m.id ?? 0),
      role: m.role === 'user' ? 'user' : 'assistant',
      content: String(m.content ?? ''),
      retrieved_products: rawCited.map((p) =>
        normalizeProduct(p as Record<string, unknown>)
      ),
      grounded: typeof m.grounded === 'boolean' ? m.grounded : null,
      created_at: String(m.created_at ?? ''),
    }
  })

  return {
    id: String(data.id ?? conversationId),
    title: String(data.title ?? 'Conversation'),
    created_at: String(data.created_at ?? ''),
    updated_at: String(data.updated_at ?? ''),
    messages,
  }
}

export async function renameConversation(
  conversationId: string,
  payload: ConversationRenameRequest
): Promise<ConversationSummary> {
  return requestJson<ConversationSummary>(
    `/conversations/${encodeURIComponent(conversationId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
      requireAuth: true,
      timeoutMs: 10000,
    }
  )
}

export async function deleteConversation(conversationId: string): Promise<void> {
  await requestJson<void>(`/conversations/${encodeURIComponent(conversationId)}`, {
    method: 'DELETE',
    requireAuth: true,
    timeoutMs: 10000,
  })
}

/* ─── Search History Endpoints ─── */

export async function getSearchHistory(params?: {
  limit?: number
  offset?: number
}): Promise<SearchHistoryListResponse> {
  const qs = new URLSearchParams()
  if (params?.limit != null) qs.set('limit', String(params.limit))
  if (params?.offset != null) qs.set('offset', String(params.offset))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  const data = await requestJson<Record<string, unknown>>(
    `/history/searches${suffix}`,
    {
      requireAuth: true,
      timeoutMs: 10000,
    }
  )
  const rawItems = Array.isArray(data.items) ? data.items : []
  return {
    total: typeof data.total === 'number' ? data.total : rawItems.length,
    items: rawItems.map((item) =>
      normalizeSearchHistoryItem(item as Record<string, unknown>)
    ),
  }
}

export async function getLatestSearch(): Promise<SearchHistoryItem | null> {
  const data = await requestJson<LatestSearchResponse | Record<string, unknown>>(
    '/history/searches/latest',
    {
      requireAuth: true,
      timeoutMs: 10000,
    }
  )
  const rawSearch = (data as Record<string, unknown>)?.search
  if (!rawSearch || typeof rawSearch !== 'object') {
    return null
  }
  return normalizeSearchHistoryItem(rawSearch as Record<string, unknown>)
}

export async function deleteSearchHistoryItem(searchId: number): Promise<void> {
  await requestJson<void>(`/history/searches/${searchId}`, {
    method: 'DELETE',
    requireAuth: true,
    timeoutMs: 8000,
  })
}

export async function clearSearchHistory(): Promise<ClearHistoryResponse> {
  return requestJson<ClearHistoryResponse>('/history/searches', {
    method: 'DELETE',
    requireAuth: true,
    timeoutMs: 8000,
  })
}

/* ─── Health, Classification, Search & RAG ─── */

export async function getHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/health', {
    timeoutMs: 6000,
    suppressAuthRedirect: true,
  })
}

export async function classifyQuery(
  payload: ClassifyRequest,
  signal?: AbortSignal
): Promise<ClassifyResponse> {
  const data = await requestJson<Record<string, unknown>>('/classify', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
    timeoutMs: 8000,
    suppressAuthRedirect: true,
  })
  return {
    label: normalizeIntent(data.label ?? data.intent),
    confidence: typeof data.confidence === 'number' ? data.confidence : 0,
    low_confidence: Boolean(data.low_confidence),
    latency_ms: typeof data.latency_ms === 'number' ? data.latency_ms : undefined,
  }
}

export async function runUnifiedQuery(payload: QueryRequest): Promise<QueryResponse> {
  const started = performance.now()
  const data = await requestJson<Record<string, unknown>>('/query', {
    method: 'POST',
    body: JSON.stringify(payload),
    timeoutMs: 25000,
  })
  const elapsed = performance.now() - started

  const classification =
    (data.classification as Record<string, unknown> | undefined) ?? {}
  const nestedResult = data.result
  const nestedObj =
    nestedResult && typeof nestedResult === 'object' && !Array.isArray(nestedResult)
      ? (nestedResult as Record<string, unknown>)
      : undefined

  const routeRaw = String(data.route ?? '').toLowerCase()
  const intent = normalizeIntent(
    data.intent ??
      data.predicted_intent ??
      classification.label ??
      (routeRaw === 'rag' ? 'info' : 'search')
  )
  const route: 'retrieval' | 'rag' =
    routeRaw === 'rag' || (!routeRaw && intent === 'info') ? 'rag' : 'retrieval'

  const confidence =
    typeof data.confidence === 'number'
      ? data.confidence
      : typeof classification.confidence === 'number'
        ? classification.confidence
        : 0

  const rawResults = Array.isArray(nestedResult)
    ? nestedResult
    : Array.isArray(nestedObj?.results)
      ? (nestedObj.results as unknown[])
      : Array.isArray(data.results)
        ? data.results
        : Array.isArray(data.products)
          ? data.products
          : []

  const rawCited = Array.isArray(nestedObj?.retrieved_products)
    ? (nestedObj.retrieved_products as unknown[])
    : Array.isArray(data.retrieved_products)
      ? data.retrieved_products
      : route === 'rag'
        ? rawResults
        : []

  const answer =
    typeof nestedObj?.answer === 'string'
      ? nestedObj.answer
      : typeof data.answer === 'string'
        ? data.answer
        : typeof data.response === 'string'
          ? data.response
          : undefined

  const grounded =
    typeof nestedObj?.grounded === 'boolean'
      ? nestedObj.grounded
      : typeof data.grounded === 'boolean'
        ? data.grounded
        : undefined

  const conversationId =
    typeof data.conversation_id === 'string'
      ? data.conversation_id
      : typeof nestedObj?.conversation_id === 'string'
        ? nestedObj.conversation_id
        : null

  return {
    query: String(data.query ?? payload.query),
    route,
    intent,
    confidence,
    low_confidence: Boolean(data.low_confidence ?? classification.low_confidence),
    latency_ms:
      typeof data.latency_ms === 'number' ? data.latency_ms : elapsed,
    method:
      (data.method as RetrievalMethod | undefined) ??
      (nestedObj?.method as RetrievalMethod | undefined) ??
      payload.method ??
      'hybrid',
    results: rawResults.map((item) => normalizeProduct(item as Record<string, unknown>)),
    answer,
    grounded,
    retrieved_products: rawCited.map((item) =>
      normalizeProduct(item as Record<string, unknown>)
    ),
    conversation_id: conversationId,
  }
}

export async function searchProducts(payload: SearchRequest): Promise<SearchResponse> {
  const started = performance.now()
  const data = await requestJson<Record<string, unknown>>('/search', {
    method: 'POST',
    body: JSON.stringify(payload),
    timeoutMs: 15000,
  })
  const elapsed = performance.now() - started
  const rawResults = Array.isArray(data.results)
    ? data.results
    : Array.isArray(data.products)
      ? data.products
      : []

  return {
    query: String(data.query ?? payload.query),
    method: (data.method as RetrievalMethod | undefined) ?? payload.method ?? 'hybrid',
    results: rawResults.map((item) => normalizeProduct(item as Record<string, unknown>)),
    latency_ms: typeof data.latency_ms === 'number' ? data.latency_ms : elapsed,
    total:
      typeof data.count === 'number'
        ? data.count
        : typeof data.total === 'number'
          ? data.total
          : rawResults.length,
  }
}

export async function chatAdvisor(payload: ChatRequest): Promise<ChatResponse> {
  const started = performance.now()
  const data = await requestJson<Record<string, unknown>>('/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
    timeoutMs: 30000,
  })
  const elapsed = performance.now() - started
  const rawCited = Array.isArray(data.retrieved_products)
    ? data.retrieved_products
    : []

  return {
    answer: String(data.answer ?? data.response ?? ''),
    retrieved_products: rawCited.map((item) =>
      normalizeProduct(item as Record<string, unknown>)
    ),
    grounded: Boolean(data.grounded),
    latency_ms: typeof data.latency_ms === 'number' ? data.latency_ms : elapsed,
    conversation_id:
      typeof data.conversation_id === 'string' ? data.conversation_id : null,
    used_fallback: Boolean(data.used_fallback),
    provider: typeof data.provider === 'string' ? data.provider : null,
    refused: Boolean(data.refused),
  }
}

export async function streamChatAdvisor(
  payload: ChatRequest,
  callbacks?: ChatStreamCallbacks,
  signal?: AbortSignal
): Promise<ChatResponse> {
  const started = performance.now()

  let res: Response
  try {
    res = await fetchWithAuthRetry('/chat/stream', {
      method: 'POST',
      body: JSON.stringify(payload),
      signal,
      timeoutMs: 60000,
      extraHeaders: {
        Accept: 'text/event-stream',
      },
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Response generation was stopped.', { isOffline: false })
    }
    throw new ApiError(
      `Unable to reach the ilectronic ML backend at ${API_BASE_URL}. Verify the FastAPI server is running.`,
      { isOffline: true }
    )
  }

  if (!res.ok) {
    const detail = await extractErrorDetail(res)
    throw new ApiError(detail, {
      status: res.status,
      detail,
    })
  }

  const contentType = res.headers.get('content-type') || ''
  if (!res.body || contentType.includes('application/json')) {
    const data = (await res.json()) as Record<string, unknown>
    const rawCited = Array.isArray(data.retrieved_products)
      ? data.retrieved_products
      : []
    const normalized: ChatResponse = {
      answer: String(data.answer ?? data.response ?? ''),
      retrieved_products: rawCited.map((item) =>
        normalizeProduct(item as Record<string, unknown>)
      ),
      grounded: Boolean(data.grounded),
      latency_ms: performance.now() - started,
      conversation_id:
        typeof data.conversation_id === 'string' ? data.conversation_id : null,
      used_fallback: Boolean(data.used_fallback),
      provider: typeof data.provider === 'string' ? data.provider : null,
      refused: Boolean(data.refused),
    }
    callbacks?.onSources?.({
      retrieved_products: normalized.retrieved_products,
      conversation_id: normalized.conversation_id,
    })
    callbacks?.onDone?.(normalized)
    return normalized
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  let accumulatedText = ''
  let retrievedProducts: Product[] = []
  let grounded = false
  let usedFallback = false
  let provider: string | null = null
  let refused = false
  let conversationId: string | null = payload.conversation_id ?? null
  let doneReceived = false

  const processEventBlock = (block: string) => {
    const trimmedBlock = block.trim()
    if (!trimmedBlock) return

    let eventName = 'message'
    const dataLines: string[] = []

    for (const rawLine of trimmedBlock.split(/\r?\n/)) {
      if (rawLine.startsWith('event:')) {
        eventName = rawLine.slice(6).trim()
      } else if (rawLine.startsWith('data:')) {
        dataLines.push(rawLine.slice(5).trimStart())
      }
    }

    if (dataLines.length === 0) return
    const rawData = dataLines.join('\n')
    if (rawData === '[DONE]') return

    let parsed: Record<string, unknown>
    try {
      parsed = JSON.parse(rawData) as Record<string, unknown>
    } catch {
      if (eventName === 'fallback') {
      accumulatedText = ''
      usedFallback = true
      provider = 'fallback'
      callbacks?.onFallback?.({
        reason: typeof parsed.reason === 'string' ? parsed.reason : undefined,
        failed_provider:
          typeof parsed.failed_provider === 'string'
            ? parsed.failed_provider
            : undefined,
      })
      return
    }

    if (eventName === 'token') {
        accumulatedText += rawData
        callbacks?.onToken?.(rawData)
      }
      return
    }

    if (typeof parsed.conversation_id === 'string' && parsed.conversation_id) {
      conversationId = parsed.conversation_id
    }

    if (eventName === 'sources') {
      const rawProducts = Array.isArray(parsed.retrieved_products)
        ? parsed.retrieved_products
        : []
      retrievedProducts = rawProducts.map((item) =>
        normalizeProduct(item as Record<string, unknown>)
      )
      callbacks?.onSources?.({
        retrieved_products: retrievedProducts,
        conversation_id: conversationId,
      })
      return
    }

    if (eventName === 'fallback') {
      accumulatedText = ''
      usedFallback = true
      provider = 'fallback'
      callbacks?.onFallback?.({
        reason: typeof parsed.reason === 'string' ? parsed.reason : undefined,
        failed_provider:
          typeof parsed.failed_provider === 'string'
            ? parsed.failed_provider
            : undefined,
      })
      return
    }

    if (eventName === 'token') {
      const chunk =
        typeof parsed.token === 'string'
          ? parsed.token
          : typeof parsed.delta === 'string'
            ? parsed.delta
            : typeof parsed.content === 'string'
              ? parsed.content
              : ''
      if (chunk) {
        accumulatedText += chunk
        callbacks?.onToken?.(chunk)
      }
      return
    }

    if (eventName === 'done') {
      doneReceived = true
      if (typeof parsed.answer === 'string') {
        accumulatedText = parsed.answer
      }
      if (typeof parsed.grounded === 'boolean') {
        grounded = parsed.grounded
      }
      if (typeof parsed.used_fallback === 'boolean') {
        usedFallback = parsed.used_fallback
      }
      if (typeof parsed.provider === 'string') {
        provider = parsed.provider
      }
      if (typeof parsed.refused === 'boolean') {
        refused = parsed.refused
      }
      if (Array.isArray(parsed.retrieved_products)) {
        retrievedProducts = parsed.retrieved_products.map((item) =>
          normalizeProduct(item as Record<string, unknown>)
        )
      }
      callbacks?.onDone?.({
        answer: accumulatedText,
        retrieved_products: retrievedProducts,
        grounded,
        latency_ms: performance.now() - started,
        conversation_id: conversationId,
        used_fallback: usedFallback,
        provider,
        refused,
      })
      return
    }

    if (eventName === 'error') {
      const msg =
        typeof parsed.detail === 'string'
          ? parsed.detail
          : typeof parsed.error === 'string'
            ? parsed.error
            : typeof parsed.message === 'string'
              ? parsed.message
              : 'Streaming error from AI Assistant.'
      throw new ApiError(msg, { detail: msg })
    }
  }

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const blocks = buffer.split(/\r?\n\r?\n/)
      buffer = blocks.pop() ?? ''

      for (const block of blocks) {
        processEventBlock(block)
      }
    }

    buffer += decoder.decode()
    if (buffer.trim()) {
      processEventBlock(buffer)
    }
  } catch (err) {
    if (err instanceof ApiError) {
      throw err
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Response generation was stopped.', { isOffline: false })
    }
    throw new ApiError(
      err instanceof Error ? err.message : 'Lost connection while streaming response.'
    )
  } finally {
    reader.releaseLock()
  }

  const finalResponse: ChatResponse = {
    answer: accumulatedText,
    retrieved_products: retrievedProducts,
    grounded,
    latency_ms: performance.now() - started,
    conversation_id: conversationId,
    used_fallback: usedFallback,
    provider,
    refused,
  }

  if (!doneReceived) {
    callbacks?.onDone?.(finalResponse)
  }

  return finalResponse
}

/* ─── Catalog, Model Info, Analytics & Feedback ─── */

export async function getProducts(
  params: ProductListParams = {}
): Promise<ProductListResponse> {
  const searchParams = new URLSearchParams()
  if (params.category) searchParams.set('category', params.category)
  if (params.brand) searchParams.set('brand', params.brand)
  if (params.min_price !== undefined && !Number.isNaN(params.min_price)) {
    searchParams.set('min_price', String(params.min_price))
  }
  if (params.max_price !== undefined && !Number.isNaN(params.max_price)) {
    searchParams.set('max_price', String(params.max_price))
  }
  if (params.sort && params.sort !== 'default') {
    searchParams.set('sort', params.sort)
  }
  searchParams.set('page', String(params.page ?? 1))
  searchParams.set('page_size', String(params.page_size ?? 20))

  const qs = searchParams.toString()
  const data = await requestJson<Record<string, unknown>>(
    `/products${qs ? `?${qs}` : ''}`
  )

  const rawItems = Array.isArray(data.items)
    ? data.items
    : Array.isArray(data.products)
      ? data.products
      : Array.isArray(data.results)
        ? data.results
        : []

  const page = typeof data.page === 'number' ? data.page : params.page ?? 1
  const pageSize =
    typeof data.page_size === 'number' ? data.page_size : params.page_size ?? 20
  const total = typeof data.total === 'number' ? data.total : rawItems.length
  const totalPages =
    typeof data.total_pages === 'number'
      ? data.total_pages
      : Math.max(1, Math.ceil(total / pageSize))

  return {
    items: rawItems.map((item) => normalizeProduct(item as Record<string, unknown>)),
    total,
    page,
    page_size: pageSize,
    total_pages: totalPages,
  }
}

export async function getProductById(productId: string): Promise<Product> {
  const encoded = encodeProductId(productId)
  const data = await requestJson<Record<string, unknown>>(`/products/${encoded}`)
  return normalizeProduct(data)
}

export async function getCategories(): Promise<CategoryFacet[]> {
  const data = await requestJson<unknown>('/categories')
  const list = Array.isArray(data)
    ? data
    : Array.isArray((data as Record<string, unknown>)?.categories)
      ? ((data as Record<string, unknown>).categories as unknown[])
      : []

  return list.map((entry) => {
    const obj = entry as Record<string, unknown>
    return {
      category: String(obj.category ?? obj.name ?? 'unknown'),
      count: typeof obj.count === 'number' ? obj.count : 0,
      is_target: Boolean(obj.is_target),
      min_price: typeof obj.min_price === 'number' ? obj.min_price : null,
      max_price: typeof obj.max_price === 'number' ? obj.max_price : null,
    }
  })
}

export async function getModelInfo(): Promise<ModelInfoResponse> {
  const data = await requestJson<Record<string, unknown>>('/model/info')
  const model = (data.model as Record<string, unknown> | undefined) ?? {}
  const indices = (data.indices as Record<string, unknown> | undefined) ?? {}

  return {
    model_name:
      typeof data.model_name === 'string'
        ? data.model_name
        : typeof model.model_name === 'string'
          ? model.model_name
          : typeof data.name === 'string'
            ? data.name
            : undefined,
    artifact:
      typeof data.artifact === 'string'
        ? data.artifact
        : typeof model.model_file === 'string'
          ? model.model_file
          : typeof data.model_path === 'string'
            ? data.model_path
            : undefined,
    model_version:
      typeof data.model_version === 'string'
        ? data.model_version
        : typeof model.created_at_utc === 'string'
          ? model.created_at_utc
          : typeof data.version === 'string'
            ? data.version
            : undefined,
    classifier_type:
      typeof data.classifier_type === 'string'
        ? data.classifier_type
        : typeof model.model_name === 'string'
          ? model.model_name
          : typeof data.model_type === 'string'
            ? data.model_type
            : undefined,
    catalog_size:
      typeof data.catalog_size === 'number'
        ? data.catalog_size
        : typeof indices.products_indexed === 'number'
          ? indices.products_indexed
          : undefined,
    index_dimensions:
      (data.index_dimensions as Record<string, number | string> | number | null) ??
      (Object.keys(indices).length > 0
        ? (indices as Record<string, number | string>)
        : null),
    retrieval_methods: Array.isArray(data.retrieval_methods)
      ? data.retrieval_methods.map(String)
      : undefined,
    embedding_model:
      typeof data.embedding_model === 'string'
        ? data.embedding_model
        : typeof indices.dense_backend === 'string'
          ? `${indices.dense_backend} (${indices.dense_dim ?? '--'}d)`
          : undefined,
    llm_model: typeof data.llm_model === 'string' ? data.llm_model : undefined,
    raw: data,
  }
}

export async function getAnalytics(): Promise<AnalyticsResponse> {
  const data = await requestJson<Record<string, unknown>>('/analytics')
  const summary = (data.summary as Record<string, unknown> | undefined) ?? {}
  const dist =
    (summary.intent_counts as Record<string, unknown> | undefined) ??
    (data.intent_distribution as Record<string, unknown> | undefined) ??
    (data.intents as Record<string, unknown> | undefined) ??
    {}
  const latency =
    (data.latency as Record<string, unknown> | undefined) ?? {}
  const drift =
    (data.drift as Record<string, unknown> | undefined) ?? {}

  const driftDetected =
    typeof data.drift_detected === 'boolean'
      ? data.drift_detected
      : typeof drift.detected === 'boolean'
        ? drift.detected
        : typeof drift.drift_detected === 'boolean'
          ? drift.drift_detected
          : String(data.drift_status ?? drift.status ?? '').toLowerCase().includes('drift')

  const reasons = Array.isArray(drift.reasons) ? drift.reasons.map(String).join(' ') : undefined

  return {
    total_queries:
      typeof summary.total_queries === 'number'
        ? summary.total_queries
        : typeof data.total_queries === 'number'
          ? data.total_queries
          : typeof data.query_volume === 'number'
            ? data.query_volume
            : undefined,
    intent_distribution: {
      search: typeof dist.search === 'number' ? dist.search : undefined,
      info: typeof dist.info === 'number' ? dist.info : undefined,
    },
    mean_confidence:
      typeof summary.mean_confidence === 'number'
        ? summary.mean_confidence
        : typeof data.mean_confidence === 'number'
          ? data.mean_confidence
          : typeof data.avg_confidence === 'number'
            ? data.avg_confidence
            : undefined,
    latency_p50_ms:
      typeof summary.p50_latency_ms === 'number'
        ? summary.p50_latency_ms
        : typeof data.latency_p50_ms === 'number'
          ? data.latency_p50_ms
          : typeof latency.p50 === 'number'
            ? latency.p50
            : typeof latency.p50_ms === 'number'
              ? latency.p50_ms
              : undefined,
    latency_p95_ms:
      typeof summary.p95_latency_ms === 'number'
        ? summary.p95_latency_ms
        : typeof data.latency_p95_ms === 'number'
          ? data.latency_p95_ms
          : typeof latency.p95 === 'number'
            ? latency.p95
            : typeof latency.p95_ms === 'number'
              ? latency.p95_ms
              : undefined,
    drift_detected: driftDetected,
    drift_status:
      typeof data.drift_status === 'string'
        ? data.drift_status
        : typeof drift.status === 'string'
          ? drift.status.toUpperCase()
          : driftDetected
            ? 'DRIFT DETECTED'
            : 'HEALTHY',
    drift_details:
      reasons ??
      (typeof drift.reason === 'string'
        ? drift.reason
        : typeof data.drift_details === 'string'
          ? data.drift_details
          : undefined),
    feedback_count:
      typeof data.feedback_count === 'number'
        ? data.feedback_count
        : Array.isArray(data.flagged_for_relabel)
          ? data.flagged_for_relabel.length
          : undefined,
    raw: data,
  }
}

export async function submitFeedback(
  payload: FeedbackRequest
): Promise<FeedbackResponse> {
  return requestJson<FeedbackResponse>('/feedback', {
    method: 'POST',
    body: JSON.stringify(payload),
    timeoutMs: 8000,
  })
}

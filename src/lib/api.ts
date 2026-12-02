import { encodeProductId } from './format'
import type {
  AnalyticsResponse,
  CategoryFacet,
  ChatRequest,
  ChatResponse,
  ClassifyRequest,
  ClassifyResponse,
  FeedbackRequest,
  FeedbackResponse,
  HealthResponse,
  IntentLabel,
  ModelInfoResponse,
  Product,
  ProductListParams,
  ProductListResponse,
  ProductSearchResult,
  QueryRequest,
  QueryResponse,
  RetrievalMethod,
  SearchRequest,
  SearchResponse,
} from '../types/api'

const RAW_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1'

export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '')

export class ApiError extends Error {
  status?: number
  isOffline: boolean
  detail?: string

  constructor(message: string, options?: { status?: number; isOffline?: boolean; detail?: string }) {
    super(message)
    this.name = 'ApiError'
    this.status = options?.status
    this.isOffline = Boolean(options?.isOffline)
    this.detail = options?.detail
  }
}

async function requestJson<T>(
  path: string,
  init?: RequestInit & { timeoutMs?: number }
): Promise<T> {
  const { timeoutMs = 15000, ...fetchInit } = init ?? {}
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  // Support external signal alongside timeout
  if (fetchInit.signal) {
    fetchInit.signal.addEventListener('abort', () => controller.abort(), { once: true })
  }

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...fetchInit,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(fetchInit.headers ?? {}),
      },
    })

    if (!res.ok) {
      let detail = res.statusText
      try {
        const errBody = (await res.json()) as { detail?: string; message?: string }
        detail = errBody.detail || errBody.message || detail
      } catch {
        // ignore JSON parse errors on error response
      }
      throw new ApiError(`API ${res.status}: ${detail}`, {
        status: res.status,
        detail,
      })
    }

    return (await res.json()) as T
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
  } finally {
    clearTimeout(timer)
  }
}

function normalizeIntent(raw: unknown): IntentLabel {
  const str = String(raw ?? 'search').toLowerCase()
  return str === 'info' || str === 'rag' || str === 'advisory' ? 'info' : 'search'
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

export async function getHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/health', { timeoutMs: 6000 })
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
    total: typeof data.total === 'number' ? data.total : rawResults.length,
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
  }
}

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

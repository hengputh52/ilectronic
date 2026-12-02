export type RetrievalMethod = 'hybrid' | 'bm25' | 'tfidf' | 'dense'

export type IntentLabel = 'search' | 'info'

export type SortOption = 'default' | 'price_asc' | 'price_desc' | 'rating_desc'

export interface Product {
  product_id: string
  title: string
  brand?: string | null
  category?: string | null
  price?: number | null
  rating?: number | null
  review_count?: number | null
  description?: string | null
  image_url?: string | null
  source_url?: string | null
  specs?: Record<string, string | number | boolean | null> | null
  score?: number | null
  relevance_score?: number | null
}

export interface ProductSearchResult extends Product {
  score?: number | null
  rank?: number | null
}

export interface HealthResponse {
  status: string
  catalog_size?: number
  model_loaded?: boolean
  version?: string
  uptime_seconds?: number
}

export interface ClassifyRequest {
  query: string
}

export interface ClassifyResponse {
  label: IntentLabel
  confidence: number
  low_confidence?: boolean
  latency_ms?: number
}

export interface ChatHistoryMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface QueryRequest {
  query: string
  session_id?: string
  method?: RetrievalMethod
  top_k?: number
  category?: string
  max_price?: number
  history?: ChatHistoryMessage[]
}

export interface QueryResponse {
  query: string
  route: 'retrieval' | 'rag'
  intent: IntentLabel
  confidence: number
  low_confidence?: boolean
  latency_ms?: number
  method?: RetrievalMethod
  results: ProductSearchResult[]
  answer?: string
  grounded?: boolean
  retrieved_products: Product[]
}

export interface SearchRequest {
  query: string
  method?: RetrievalMethod
  top_k?: number
  category?: string
  max_price?: number
}

export interface SearchResponse {
  query?: string
  method: RetrievalMethod
  results: ProductSearchResult[]
  latency_ms?: number
  total?: number
}

export interface ChatRequest {
  query: string
  history?: ChatHistoryMessage[]
  top_k?: number
}

export interface ChatResponse {
  answer: string
  retrieved_products: Product[]
  grounded: boolean
  latency_ms?: number
}

export interface ProductListParams {
  category?: string
  brand?: string
  min_price?: number
  max_price?: number
  sort?: SortOption
  page?: number
  page_size?: number
}

export interface ProductListResponse {
  items: Product[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface CategoryFacet {
  category: string
  count: number
  is_target?: boolean
  min_price?: number | null
  max_price?: number | null
}

export interface ModelInfoResponse {
  model_name?: string
  artifact?: string
  model_version?: string
  classifier_type?: string
  catalog_size?: number
  index_dimensions?: Record<string, number | string> | number | null
  retrieval_methods?: string[]
  embedding_model?: string
  llm_model?: string
  raw: Record<string, unknown>
}

export interface AnalyticsResponse {
  total_queries?: number
  intent_distribution?: {
    search?: number
    info?: number
  }
  mean_confidence?: number
  latency_p50_ms?: number
  latency_p95_ms?: number
  drift_detected?: boolean
  drift_status?: string
  drift_details?: string
  feedback_count?: number
  raw: Record<string, unknown>
}

export interface FeedbackRequest {
  query: string
  label: IntentLabel
}

export interface FeedbackResponse {
  status?: string
  recorded?: boolean
  message?: string
}

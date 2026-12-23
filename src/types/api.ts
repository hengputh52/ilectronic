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
  conversation_id?: string | null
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
  conversation_id?: string | null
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
  conversation_id?: string | null
}

export interface ChatResponse {
  answer: string
  retrieved_products: Product[]
  grounded: boolean
  latency_ms?: number
  conversation_id?: string | null
  used_fallback?: boolean
  provider?: string | null
  refused?: boolean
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

/* ─── Auth ─── */

export type UserRole = 'user' | 'admin'

export interface UserPublic {
  id: string
  email: string
  display_name: string
  role: UserRole
  created_at: string
}

export interface SignupRequest {
  email: string
  password: string
  display_name?: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RefreshRequest {
  refresh_token: string
}

export interface LogoutRequest {
  refresh_token?: string | null
  all_sessions?: boolean
}

export interface AuthResponse {
  user: UserPublic
  access_token: string
  refresh_token: string
  token_type?: string
  expires_in: number
}

/* ─── Conversations & Chat History ─── */

export interface ConversationSummary {
  id: string
  title: string
  message_count: number
  last_message_preview: string
  created_at: string
  updated_at: string
}

export interface ConversationListResponse {
  total: number
  items: ConversationSummary[]
}

export interface ChatMessageItem {
  id: number
  role: 'user' | 'assistant'
  content: string
  retrieved_products: Product[]
  grounded?: boolean | null
  created_at: string
}

export interface ConversationDetail {
  id: string
  title: string
  created_at: string
  updated_at: string
  messages: ChatMessageItem[]
}

export interface ConversationCreateRequest {
  title?: string | null
}

export interface ConversationRenameRequest {
  title: string
}

export interface ChatStreamCallbacks {
  onSources?: (payload: {
    retrieved_products: Product[]
    conversation_id?: string | null
  }) => void
  onToken?: (token: string) => void
  onFallback?: (payload: { reason?: string; failed_provider?: string }) => void
  onDone?: (payload: ChatResponse) => void
}

/* ─── Search History ─── */

export interface SearchHistoryItem {
  id: number
  query: string
  intent?: string | null
  route?: string | null
  method?: RetrievalMethod | null
  category?: string | null
  max_price?: number | null
  result_count: number
  conversation_id?: string | null
  created_at: string
}

export interface SearchHistoryListResponse {
  total: number
  items: SearchHistoryItem[]
}

export interface LatestSearchResponse {
  search: SearchHistoryItem | null
}

export interface ClearHistoryResponse {
  deleted: number
}

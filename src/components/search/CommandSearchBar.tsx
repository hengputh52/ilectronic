import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Clock,
  History,
  Loader2,
  Lock,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { classifyQuery } from '../../lib/api'
import {
  formatConfidence,
  formatPrice,
  formatRelativeTime,
} from '../../lib/format'
import type {
  CategoryFacet,
  ClassifyResponse,
  RetrievalMethod,
  SearchHistoryItem,
} from '../../types/api'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'

const SAMPLE_QUERIES = [
  'sony wh-1000xm5',
  '65w usb-c gan charger',
  'which laptop is best for programming?',
  'compare noise cancelling headphones',
]

const METHODS: { id: RetrievalMethod; label: string }[] = [
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'bm25', label: 'BM25' },
  { id: 'tfidf', label: 'TF-IDF' },
  { id: 'dense', label: 'Dense' },
]

function prettyCategory(category: string) {
  return category
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

interface CommandSearchBarProps {
  query: string
  onQueryChange: (val: string) => void
  method: RetrievalMethod
  onMethodChange: (method: RetrievalMethod) => void
  category?: string
  onCategoryChange?: (category: string) => void
  maxPrice?: string
  onMaxPriceChange?: (maxPrice: string) => void
  categories?: CategoryFacet[]
  onSubmit: (
    submittedQuery: string,
    method: RetrievalMethod,
    filters?: { category?: string; maxPrice?: string }
  ) => void
  isLoading?: boolean
  enableLiveClassify?: boolean
  isAuthenticated?: boolean
  recentSearches?: SearchHistoryItem[]
  isLoadingHistory?: boolean
  isClearingHistory?: boolean
  onSelectRecentSearch?: (item: SearchHistoryItem) => void
  onDeleteRecentSearch?: (searchId: number) => void
  onClearRecentSearches?: () => void
  onPromptSignIn?: () => void
}

export function CommandSearchBar({
  query,
  onQueryChange,
  method,
  onMethodChange,
  category = '',
  onCategoryChange,
  maxPrice = '',
  onMaxPriceChange,
  categories = [],
  onSubmit,
  isLoading = false,
  enableLiveClassify = true,
  isAuthenticated = false,
  recentSearches = [],
  isLoadingHistory = false,
  isClearingHistory = false,
  onSelectRecentSearch,
  onDeleteRecentSearch,
  onClearRecentSearches,
  onPromptSignIn,
}: CommandSearchBarProps) {
  const [livePreview, setLivePreview] = useState<ClassifyResponse | null>(null)
  const [classifying, setClassifying] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const trimmedQuery = query.trim()
  const showLivePreview = trimmedQuery.length >= 3 ? livePreview : null
  const showClassifying = trimmedQuery.length >= 3 && classifying

  const activeFilterCount =
    (category.trim() ? 1 : 0) + (maxPrice.trim() ? 1 : 0)

  const filteredHistory = useMemo(() => {
    if (!trimmedQuery) return recentSearches
    const needle = trimmedQuery.toLowerCase()
    return recentSearches.filter((item) =>
      item.query.toLowerCase().includes(needle)
    )
  }, [recentSearches, trimmedQuery])

  useEffect(() => {
    if (!dropdownOpen) return
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false)
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleKey)
    }
  }, [dropdownOpen])

  useEffect(() => {
    if (!enableLiveClassify || trimmedQuery.length < 3) return

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setClassifying(true)
      try {
        const res = await classifyQuery({ query: trimmedQuery }, controller.signal)
        setLivePreview(res)
      } catch {
        setLivePreview(null)
      } finally {
        setClassifying(false)
      }
    }, 280)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [trimmedQuery, enableLiveClassify])

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!trimmedQuery) return
    setDropdownOpen(false)
    onSubmit(trimmedQuery, method, { category, maxPrice })
  }

  const shouldRenderDropdown =
    dropdownOpen &&
    (isAuthenticated
      ? isLoadingHistory ||
        filteredHistory.length > 0 ||
        (!trimmedQuery && recentSearches.length === 0)
      : !trimmedQuery)

  const parsedMaxPrice = maxPrice.trim() ? Number(maxPrice) : null

  return (
    <div ref={containerRef} className="mx-auto w-full max-w-3xl space-y-3.5">
      <div className="relative">
        <form onSubmit={handleFormSubmit}>
          <div className="flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white p-2 shadow-[0_8px_30px_rgba(17,19,21,0.06)] transition-all duration-150 focus-within:border-[#111315]/35 focus-within:shadow-[0_10px_36px_rgba(17,19,21,0.09)]">
            <div className="relative flex flex-1 items-center">
              <Search
                className="pointer-events-none ml-3.5 h-4 w-4 shrink-0 text-[#9CA3AF]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={query}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  onQueryChange(e.target.value)
                  setDropdownOpen(true)
                }}
                placeholder='Search hardware ("sony wh-1000xm5") or ask a question...'
                aria-label="Search electronics or ask AI Assistant"
                aria-expanded={shouldRenderDropdown}
                aria-autocomplete="list"
                className="h-11 w-full bg-transparent pr-8 pl-3 text-sm text-[#111315] placeholder:text-[#9CA3AF] focus:outline-none sm:text-[15px]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    onQueryChange('')
                    setDropdownOpen(true)
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#9CA3AF] hover:bg-[#F3F4F6] hover:text-[#111315]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={!trimmedQuery || isLoading}
              className="h-11 shrink-0 px-5"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>Search</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Recent Searches Dropdown */}
        {shouldRenderDropdown && (
          <div
            role="listbox"
            aria-label="Recent searches"
            className="absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white text-left shadow-[0_18px_48px_rgba(17,19,21,0.12)]"
          >
            {isAuthenticated ? (
              <div>
                <div className="flex items-center justify-between border-b border-[#F3F4F6] bg-[#FAFAFB] px-4 py-2.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#4B5563]">
                    <History className="h-3.5 w-3.5 text-[#6B7280]" strokeWidth={1.75} />
                    <span>Recent searches</span>
                    {recentSearches.length > 0 && (
                      <span className="rounded-full bg-[#ECEEF1] px-1.5 py-0.5 font-mono text-[10px] text-[#4B5563]">
                        {filteredHistory.length}
                      </span>
                    )}
                  </div>

                  {recentSearches.length > 0 && onClearRecentSearches && (
                    <button
                      type="button"
                      disabled={isClearingHistory}
                      onClick={() => onClearRecentSearches()}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-[#6B7280] transition-colors hover:bg-[#FEE2E2] hover:text-[#B91C1C] disabled:opacity-50"
                    >
                      <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                      {isClearingHistory ? 'Clearing...' : 'Clear all'}
                    </button>
                  )}
                </div>

                {isLoadingHistory && recentSearches.length === 0 ? (
                  <div className="space-y-2 p-3">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="skeleton-shimmer h-9 rounded-xl" />
                    ))}
                  </div>
                ) : filteredHistory.length === 0 ? (
                  <div className="px-4 py-5 text-center text-xs text-[#6B7280]">
                    No recent searches yet. Run a query to build your history.
                  </div>
                ) : (
                  <ul className="max-h-72 divide-y divide-[#F3F4F6] overflow-y-auto py-1">
                    {filteredHistory.map((item) => (
                      <li
                        key={item.id}
                        className="group flex items-center justify-between gap-2 px-2 py-1 transition-colors hover:bg-[#FAFAFB]"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setDropdownOpen(false)
                            onSelectRecentSearch?.(item)
                          }}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left"
                        >
                          <Clock
                            className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF] group-hover:text-[#111315]"
                            strokeWidth={1.75}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-[#111315]">
                              {item.query}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#6B7280]">
                              {item.method && (
                                <span className="rounded-md bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#374151] uppercase">
                                  {item.method}
                                </span>
                              )}
                              {item.category && (
                                <span className="rounded-md bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-medium text-[#1D4ED8]">
                                  {prettyCategory(item.category)}
                                </span>
                              )}
                              {item.max_price != null && (
                                <span className="rounded-md bg-[#FFFBEB] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#B45309]">
                                  ≤ {formatPrice(item.max_price)}
                                </span>
                              )}
                              {item.result_count > 0 && (
                                <span className="font-mono text-[10px] text-[#9CA3AF]">
                                  {item.result_count} results
                                </span>
                              )}
                              {item.created_at && (
                                <span className="text-[10.5px] text-[#9CA3AF]">
                                  · {formatRelativeTime(item.created_at)}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>

                        {onDeleteRecentSearch && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              onDeleteRecentSearch(item.id)
                            }}
                            aria-label={`Remove "${item.query}" from search history`}
                            title="Remove from history"
                            className="mr-1 inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#9CA3AF] opacity-70 transition-colors hover:bg-[#FEE2E2] hover:text-[#B91C1C] hover:opacity-100"
                          >
                            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5 text-xs text-[#4B5563]">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F3F4F6] text-[#111315]">
                    <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </span>
                  <div>
                    <p className="font-medium text-[#111315]">
                      Sync your recent searches
                    </p>
                    <p className="text-[11px] text-[#6B7280]">
                      Sign in to save queries and resume your last search filters with one click.
                    </p>
                  </div>
                </div>
                {onPromptSignIn && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setDropdownOpen(false)
                      onPromptSignIn()
                    }}
                    className="shrink-0"
                  >
                    Sign in
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Active Restored / Selected Search Filters Bar */}
      {(activeFilterCount > 0 || filtersOpen) && (onCategoryChange || onMaxPriceChange) && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#E5E7EB] bg-white/90 px-3.5 py-2.5 text-xs shadow-2xs backdrop-blur-xs">
          <div className="flex flex-wrap items-center gap-2">
            {onCategoryChange && (
              <label className="inline-flex items-center gap-1.5 text-[#6B7280]">
                <span className="font-medium text-[#374151]">Category</span>
                <select
                  value={category}
                  onChange={(e) => onCategoryChange(e.target.value)}
                  aria-label="Filter search by category"
                  className="h-8 rounded-full border border-[#E5E7EB] bg-[#FAFAFB] px-3 text-xs font-medium text-[#111315] focus:border-[#111315]/40 focus:bg-white focus:outline-none"
                >
                  <option value="">All categories</option>
                  {categories.map((facet) => (
                    <option key={facet.category} value={facet.category}>
                      {prettyCategory(facet.category)} ({facet.count})
                    </option>
                  ))}
                  {category &&
                    !categories.some((f) => f.category === category) && (
                      <option value={category}>{prettyCategory(category)}</option>
                    )}
                </select>
              </label>
            )}

            {onMaxPriceChange && (
              <label className="inline-flex items-center gap-1.5 text-[#6B7280]">
                <span className="font-medium text-[#374151]">Max price</span>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-2.5 font-mono text-[11px] text-[#9CA3AF]">
                    $
                  </span>
                  <input
                    type="number"
                    min={1}
                    step="any"
                    value={maxPrice}
                    onChange={(e) => onMaxPriceChange(e.target.value)}
                    placeholder="Any"
                    aria-label="Filter search by maximum price"
                    className="h-8 w-28 rounded-full border border-[#E5E7EB] bg-[#FAFAFB] pr-2.5 pl-6 font-mono text-xs text-[#111315] placeholder:font-sans placeholder:text-[#9CA3AF] focus:border-[#111315]/40 focus:bg-white focus:outline-none"
                  />
                </div>
              </label>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onCategoryChange?.('')
                  onMaxPriceChange?.('')
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111315]"
              >
                <X className="h-3 w-3" strokeWidth={1.75} />
                Reset filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="inline-flex cursor-pointer items-center rounded-full px-2 py-1 text-[11px] font-medium text-[#9CA3AF] hover:text-[#111315]"
            >
              Hide
            </button>
          </div>
        </div>
      )}

      {/* Clean Secondary Row: Live Intent Preview + Filter Toggle + Method Switcher */}
      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
          {showClassifying && (
            <Badge variant="neutral">
              <Loader2 className="h-3 w-3 animate-spin" />
              Detecting intent...
            </Badge>
          )}
          {!showClassifying && showLivePreview && (
            <Badge
              variant={
                showLivePreview.low_confidence
                  ? 'warning'
                  : showLivePreview.label === 'info'
                    ? 'blue'
                    : 'dark'
              }
            >
              <Sparkles className="h-3 w-3" strokeWidth={1.75} />
              {showLivePreview.label === 'info' ? 'AI Assistant (RAG)' : 'Catalog Search'} ·{' '}
              <span className="font-mono">
                {formatConfidence(showLivePreview.confidence)}
              </span>
            </Badge>
          )}

          {!filtersOpen && category && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-medium text-[#1D4ED8]">
              {prettyCategory(category)}
              {onCategoryChange && (
                <button
                  type="button"
                  onClick={() => onCategoryChange('')}
                  aria-label="Clear category filter"
                  className="cursor-pointer rounded-full hover:bg-[#DBEAFE]"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </span>
          )}

          {!filtersOpen && parsedMaxPrice != null && !Number.isNaN(parsedMaxPrice) && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#B45309]">
              ≤ {formatPrice(parsedMaxPrice)}
              {onMaxPriceChange && (
                <button
                  type="button"
                  onClick={() => onMaxPriceChange('')}
                  aria-label="Clear max price filter"
                  className="cursor-pointer rounded-full hover:bg-[#FEF3C7]"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </span>
          )}

          {!showClassifying &&
            !showLivePreview &&
            SAMPLE_QUERIES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setDropdownOpen(false)
                  onQueryChange(sample)
                  onSubmit(sample, method, { category, maxPrice })
                }}
                className="cursor-pointer rounded-full border border-[#E5E7EB] bg-[#FAFAFB] px-3 py-1 text-xs text-[#4B5563] transition-colors hover:border-[#9CA3AF] hover:bg-white hover:text-[#111315]"
              >
                {sample}
              </button>
            ))}
        </div>

        {/* Filter Button + Minimal Segmented Retrieval Selector */}
        <div className="flex shrink-0 items-center gap-2">
          {(onCategoryChange || onMaxPriceChange) && (
            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className={`inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors ${
                filtersOpen || activeFilterCount > 0
                  ? 'border-[#111315] bg-[#111315] text-white'
                  : 'border-[#E5E7EB] bg-[#F7F7F8] text-[#4B5563] hover:border-[#9CA3AF] hover:bg-white hover:text-[#111315]'
              }`}
            >
              <SlidersHorizontal className="h-3 w-3" strokeWidth={1.75} />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-white/20 px-1.5 font-mono text-[10px]">
                  {activeFilterCount}
                </span>
              )}
            </button>
          )}

          <div className="inline-flex shrink-0 items-center rounded-full border border-[#E5E7EB] bg-[#F7F7F8] p-0.5">
            {METHODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onMethodChange(m.id)}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  method === m.id
                    ? 'bg-white text-[#111315] shadow-xs'
                    : 'text-[#6B7280] hover:text-[#111315]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

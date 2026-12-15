import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, RotateCcw } from 'lucide-react'
import { ProductGrid } from '../components/catalog/ProductGrid'
import { CommandSearchBar } from '../components/search/CommandSearchBar'
import { InlineRagPanel } from '../components/search/InlineRagPanel'
import { IntentTelemetryBar } from '../components/search/IntentTelemetryBar'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { CategoryIcon } from '../components/ui/CategoryIcon'
import { OfflineBanner } from '../components/ui/OfflineBanner'
import { useAuth } from '../context/authContextDef'
import { useChat } from '../context/chatContextDef'
import { useHealth } from '../context/healthContextDef'
import { useSearchHistory } from '../hooks/useSearchHistory'
import {
  chatAdvisor,
  getCategories,
  getProducts,
  runUnifiedQuery,
  searchProducts,
  submitFeedback,
} from '../lib/api'
import { formatPrice, generateSessionId } from '../lib/format'
import type {
  CategoryFacet,
  IntentLabel,
  Product,
  QueryResponse,
  RetrievalMethod,
  SearchHistoryItem,
} from '../types/api'

const CATEGORY_METADATA: Record<string, { label: string; subtitle: string }> = {
  accessories: { label: 'Accessories', subtitle: 'Cables, hubs & add-ons' },
  phone: { label: 'Phones', subtitle: 'Flagship smartphones' },
  headphones: { label: 'Headphones', subtitle: 'ANC & studio audio' },
  pc: { label: 'Desktops & PCs', subtitle: 'Towers & mini-PCs' },
  tablet: { label: 'Tablets', subtitle: 'Portable touch displays' },
  tv: { label: 'TVs', subtitle: '4K & OLED home displays' },
  laptop: { label: 'Laptops', subtitle: 'Workstations & ultrabooks' },
  smartwatch: { label: 'Smartwatches', subtitle: 'Connected wearables' },
  charger: { label: 'Chargers', subtitle: 'GaN USB-C power adapters' },
  power_bank: { label: 'Power Banks', subtitle: 'Portable fast-charge cells' },
  printer: { label: 'Printers', subtitle: 'Laser & wireless printers' },
  speaker: { label: 'Speakers', subtitle: 'Compact wireless audio' },
  monitor: { label: 'Monitors', subtitle: '4K & USB-C displays' },
  other: { label: 'Other', subtitle: 'Specialty electronics' },
}

const DEFAULT_CATEGORIES: {
  category: string
  label: string
  subtitle: string
}[] = [
  'phone',
  'headphones',
  'laptop',
  'pc',
  'tablet',
  'smartwatch',
  'charger',
  'power_bank',
].map((category) => ({
  category,
  ...CATEGORY_METADATA[category],
}))

function parseMethodParam(raw: string | null): RetrievalMethod {
  if (raw === 'bm25' || raw === 'tfidf' || raw === 'dense' || raw === 'hybrid') {
    return raw
  }
  return 'hybrid'
}

function parseMaxPriceValue(raw?: string | null): number | undefined {
  if (!raw || !raw.trim()) return undefined
  const num = Number(raw)
  return !Number.isNaN(num) && num > 0 ? num : undefined
}

function prettyCategoryLabel(category: string) {
  return (
    CATEGORY_METADATA[category.toLowerCase()]?.label ??
    category
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (m) => m.toUpperCase())
  )
}

export function HomePage() {
  const { health, isOnline, refreshHealth } = useHealth()
  const { isAuthenticated, openAuthModal } = useAuth()
  const { openDrawer } = useChat()
  const {
    items: recentSearches,
    latestSearch,
    isLoading: isLoadingHistory,
    isClearing: isClearingHistory,
    refreshHistory,
    deleteEntry: deleteSearchEntry,
    clearAll: clearAllSearchHistory,
  } = useSearchHistory(12)

  const [searchParams, setSearchParams] = useSearchParams()
  const sessionIdRef = useRef<string>(generateSessionId())

  const [query, setQuery] = useState(() => searchParams.get('q') ?? '')
  const [method, setMethod] = useState<RetrievalMethod>(() =>
    parseMethodParam(searchParams.get('method'))
  )
  const [category, setCategory] = useState(
    () => searchParams.get('category') ?? ''
  )
  const [maxPrice, setMaxPrice] = useState(
    () => searchParams.get('max_price') ?? ''
  )

  const [result, setResult] = useState<QueryResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [queryError, setQueryError] = useState<string | null>(null)
  const [feedbackSent, setFeedbackSent] = useState(false)
  const [switchingRoute, setSwitchingRoute] = useState(false)

  const [categories, setCategories] = useState<CategoryFacet[]>([])
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([])
  const [loadingFeatured, setLoadingFeatured] = useState(true)

  const loadStorefront = useCallback(() => {
    let active = true
    getCategories()
      .then((data) => {
        if (active) setCategories(data)
      })
      .catch(() => {})

    getProducts({ page: 1, page_size: 8, sort: 'rating_desc' })
      .then((res) => {
        if (active) setFeaturedProducts(res.items)
      })
      .catch(() => {
        if (active) setFeaturedProducts([])
      })
      .finally(() => {
        if (active) setLoadingFeatured(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    return loadStorefront()
  }, [loadStorefront])

  const executeQuery = useCallback(
    async (
      q: string,
      activeMethod: RetrievalMethod,
      filters?: { category?: string; maxPrice?: string }
    ) => {
      const trimmed = q.trim()
      if (!trimmed) return

      const activeCategory = filters?.category?.trim() || undefined
      const activeMaxPrice = parseMaxPriceValue(filters?.maxPrice)

      setIsLoading(true)
      setQueryError(null)
      setFeedbackSent(false)

      try {
        const res = await runUnifiedQuery({
          query: trimmed,
          session_id: sessionIdRef.current,
          method: activeMethod,
          top_k: 12,
          category: activeCategory,
          max_price: activeMaxPrice,
        })
        setResult(res)
        setMethod(res.method ?? activeMethod)
        if (isAuthenticated) {
          refreshHistory()
        }
      } catch (err) {
        setQueryError(
          err instanceof Error
            ? err.message
            : 'Unable to execute query against the ML backend.'
        )
        setResult(null)
      } finally {
        setIsLoading(false)
      }
    },
    [isAuthenticated, refreshHistory]
  )

  const syncSearchUrl = useCallback(
    (
      nextQuery: string,
      nextMethod: RetrievalMethod,
      nextCategory: string,
      nextMaxPrice: string
    ) => {
      const params = new URLSearchParams()
      params.set('q', nextQuery)
      if (nextMethod && nextMethod !== 'hybrid') params.set('method', nextMethod)
      if (nextCategory.trim()) params.set('category', nextCategory.trim())
      if (nextMaxPrice.trim()) params.set('max_price', nextMaxPrice.trim())
      setSearchParams(params, { replace: true })
    },
    [setSearchParams]
  )

  const urlQuery = searchParams.get('q')
  const urlMethod = searchParams.get('method')
  const urlCategory = searchParams.get('category') ?? ''
  const urlMaxPrice = searchParams.get('max_price') ?? ''
  const lastExecutedUrlKeyRef = useRef<string | null>(null)

  useEffect(() => {
    const trimmed = urlQuery?.trim()
    if (!trimmed) return

    const urlKey = `${trimmed}|${urlMethod ?? ''}|${urlCategory}|${urlMaxPrice}`
    if (lastExecutedUrlKeyRef.current === urlKey) return
    lastExecutedUrlKeyRef.current = urlKey

    const resolvedMethod = parseMethodParam(urlMethod)
    const timer = window.setTimeout(() => {
      setQuery(trimmed)
      setMethod(resolvedMethod)
      setCategory(urlCategory)
      setMaxPrice(urlMaxPrice)
      executeQuery(trimmed, resolvedMethod, {
        category: urlCategory,
        maxPrice: urlMaxPrice,
      })
    }, 0)

    return () => window.clearTimeout(timer)
  }, [urlQuery, urlMethod, urlCategory, urlMaxPrice, executeQuery])

  const handleCommandSubmit = (
    submittedQuery: string,
    chosenMethod: RetrievalMethod,
    filters?: { category?: string; maxPrice?: string }
  ) => {
    const nextCategory = filters?.category ?? category
    const nextMaxPrice = filters?.maxPrice ?? maxPrice
    const urlKey = `${submittedQuery.trim()}|${chosenMethod !== 'hybrid' ? chosenMethod : ''}|${nextCategory.trim()}|${nextMaxPrice.trim()}`
    lastExecutedUrlKeyRef.current = urlKey
    syncSearchUrl(submittedQuery.trim(), chosenMethod, nextCategory, nextMaxPrice)
    executeQuery(submittedQuery, chosenMethod, {
      category: nextCategory,
      maxPrice: nextMaxPrice,
    })
  }

  const handleResumeSearchItem = (item: SearchHistoryItem) => {
    const restoredMethod: RetrievalMethod = item.method ?? 'hybrid'
    const restoredCategory = item.category ?? ''
    const restoredMaxPrice =
      item.max_price != null && !Number.isNaN(item.max_price)
        ? String(item.max_price)
        : ''

    setQuery(item.query)
    setMethod(restoredMethod)
    setCategory(restoredCategory)
    setMaxPrice(restoredMaxPrice)

    handleCommandSubmit(item.query, restoredMethod, {
      category: restoredCategory,
      maxPrice: restoredMaxPrice,
    })
  }

  const handleMethodRequery = async (newMethod: RetrievalMethod) => {
    setMethod(newMethod)
    if (!result || result.route !== 'retrieval') return

    setIsLoading(true)
    setQueryError(null)
    try {
      const res = await searchProducts({
        query: result.query,
        method: newMethod,
        top_k: 12,
        category: category.trim() || undefined,
        max_price: parseMaxPriceValue(maxPrice),
      })
      setResult((prev) =>
        prev
          ? {
              ...prev,
              method: res.method,
              results: res.results,
              latency_ms: res.latency_ms ?? prev.latency_ms,
            }
          : prev
      )
      if (isAuthenticated) {
        refreshHistory()
      }
    } catch (err) {
      setQueryError(
        err instanceof Error ? err.message : 'Failed to switch retrieval engine.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleWrongRoute = async () => {
    if (!result || switchingRoute) return
    const correctedLabel: IntentLabel =
      result.route === 'rag' ? 'search' : 'info'

    setSwitchingRoute(true)
    setQueryError(null)

    try {
      await submitFeedback({
        query: result.query,
        label: correctedLabel,
      }).catch(() => undefined)

      if (correctedLabel === 'info') {
        const ragRes = await chatAdvisor({
          query: result.query,
          history: [],
          top_k: 5,
        })
        setResult((prev) =>
          prev
            ? {
                ...prev,
                route: 'rag',
                intent: 'info',
                answer: ragRes.answer,
                grounded: ragRes.grounded,
                retrieved_products: ragRes.retrieved_products,
                conversation_id: ragRes.conversation_id,
                latency_ms: ragRes.latency_ms ?? prev.latency_ms,
              }
            : prev
        )
      } else {
        const searchRes = await searchProducts({
          query: result.query,
          method,
          top_k: 12,
          category: category.trim() || undefined,
          max_price: parseMaxPriceValue(maxPrice),
        })
        setResult((prev) =>
          prev
            ? {
                ...prev,
                route: 'retrieval',
                intent: 'search',
                method: searchRes.method,
                results: searchRes.results,
                latency_ms: searchRes.latency_ms ?? prev.latency_ms,
              }
            : prev
        )
      }

      setFeedbackSent(true)
    } catch (err) {
      setQueryError(
        err instanceof Error ? err.message : 'Failed to switch route.'
      )
    } finally {
      setSwitchingRoute(false)
    }
  }

  const displayCategories =
    categories.length > 0
      ? categories.slice(0, 8).map((c) => {
          const meta = CATEGORY_METADATA[c.category.toLowerCase()]
          return {
            category: c.category,
            label:
              meta?.label ??
              c.category
                .replace(/[_-]+/g, ' ')
                .replace(/\b\w/g, (m) => m.toUpperCase()),
            subtitle:
              c.min_price != null && c.max_price != null
                ? `${formatPrice(c.min_price)} – ${formatPrice(c.max_price)}`
                : meta?.subtitle ?? 'Explore devices',
            count: c.count,
          }
        })
      : DEFAULT_CATEGORIES.map((d) => ({ ...d, count: null as number | null }))

  return (
    <div className="flex flex-col">
      {/* EDITORIAL MINIMALIST HERO */}
      <section className="relative overflow-hidden border-b border-[#E5E7EB]/80 bg-[#F6F6F4]">
        {/* Minimalist studio electronics background image */}
        <img
          src="/hero-bg.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center select-none"
        />
        {/* Soft center legibility wash on mobile + seamless bottom fade into white */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/30 via-white/10 to-white sm:from-white/15 sm:via-transparent sm:to-white/95"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 flex items-center justify-center gap-2">
              <Badge variant={isOnline ? 'emerald' : 'neutral'} dot>
                {isOnline
                  ? `${health?.catalog_size?.toLocaleString() ?? '--'} verified devices`
                  : 'Hybrid IR · Grounded RAG'}
              </Badge>
            </div>

            <h1 className="font-display text-4xl font-semibold tracking-tight text-[#111315] sm:text-5xl lg:text-6xl">
              Find the right electronics, effortlessly.
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#6B7280] sm:text-lg">
              Search devices by model or ask natural buying questions. Smart ML routing pairs instant retrieval with grounded spec advice.
            </p>
          </div>

          {/* Last Search Quick-Resume Pill */}
          {isAuthenticated && latestSearch && (
            <div className="mx-auto mt-7 flex max-w-3xl justify-center">
              <button
                type="button"
                onClick={() => handleResumeSearchItem(latestSearch)}
                className="group inline-flex max-w-full cursor-pointer flex-wrap items-center justify-center gap-2 rounded-full border border-[#E5E7EB] bg-white/95 px-3.5 py-1.5 text-xs shadow-xs backdrop-blur-xs transition-all hover:border-[#111315]/35 hover:bg-white hover:shadow-sm"
              >
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold tracking-wide text-[#6B7280] uppercase">
                  <RotateCcw
                    className="h-3 w-3 text-[#111315] transition-transform duration-200 group-hover:-rotate-45"
                    strokeWidth={2}
                  />
                  Last Search
                </span>
                <span className="max-w-[220px] truncate font-medium text-[#111315] sm:max-w-[320px]">
                  &ldquo;{latestSearch.query}&rdquo;
                </span>
                {latestSearch.method && (
                  <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 font-mono text-[10px] font-medium text-[#374151] uppercase">
                    {latestSearch.method}
                  </span>
                )}
                {latestSearch.category && (
                  <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-medium text-[#1D4ED8]">
                    {prettyCategoryLabel(latestSearch.category)}
                  </span>
                )}
                {latestSearch.max_price != null && (
                  <span className="rounded-full bg-[#FFFBEB] px-2 py-0.5 font-mono text-[10px] font-medium text-[#B45309]">
                    ≤ {formatPrice(latestSearch.max_price)}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 font-medium text-[#111315]">
                  Resume
                  <ArrowRight
                    className="h-3 w-3 transition-transform group-hover:translate-x-0.5"
                    strokeWidth={2}
                  />
                </span>
              </button>
            </div>
          )}

          <div className={isAuthenticated && latestSearch ? 'mt-5' : 'mt-10'}>
            <CommandSearchBar
              query={query}
              onQueryChange={setQuery}
              method={method}
              onMethodChange={setMethod}
              category={category}
              onCategoryChange={setCategory}
              maxPrice={maxPrice}
              onMaxPriceChange={setMaxPrice}
              categories={categories}
              onSubmit={handleCommandSubmit}
              isLoading={isLoading}
              isAuthenticated={isAuthenticated}
              recentSearches={recentSearches}
              isLoadingHistory={isLoadingHistory}
              isClearingHistory={isClearingHistory}
              onSelectRecentSearch={handleResumeSearchItem}
              onDeleteRecentSearch={deleteSearchEntry}
              onClearRecentSearches={clearAllSearchHistory}
              onPromptSignIn={() =>
                openAuthModal(
                  'login',
                  'Sign in to save recent searches and quickly resume your last search.'
                )
              }
            />
          </div>

          {!isOnline && !queryError && (
            <div className="mx-auto mt-6 max-w-3xl">
              <OfflineBanner
                onRetry={() => {
                  refreshHealth()
                  loadStorefront()
                }}
              />
            </div>
          )}

          {queryError && (
            <div className="mx-auto mt-6 max-w-3xl">
              <OfflineBanner
                message={queryError}
                onRetry={() =>
                  executeQuery(query, method, { category, maxPrice })
                }
                retrying={isLoading}
              />
            </div>
          )}

          {/* INSTANT SEARCH / RAG RESULTS */}
          {(isLoading || result) && (
            <div className="mt-12 space-y-6">
              {result && (
                <IntentTelemetryBar
                  intent={result.intent}
                  confidence={result.confidence}
                  lowConfidence={result.low_confidence}
                  route={result.route}
                  method={result.method ?? method}
                  latencyMs={result.latency_ms}
                  onMethodSwitch={handleMethodRequery}
                  onWrongRoute={handleWrongRoute}
                  feedbackSubmitted={feedbackSent}
                  switchingRoute={switchingRoute}
                />
              )}

              {isLoading && !result ? (
                <ProductGrid products={[]} loading skeletonCount={8} />
              ) : result?.route === 'rag' ? (
                <InlineRagPanel
                  query={result.query}
                  answer={
                    result.answer ||
                    'No answer was returned by the AI Assistant for this query.'
                  }
                  grounded={result.grounded}
                  retrievedProducts={result.retrieved_products}
                  latencyMs={result.latency_ms}
                  conversationId={result.conversation_id}
                />
              ) : result ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-semibold text-[#111315]">
                        Results for &ldquo;{result.query}&rdquo;{' '}
                        <span className="font-normal text-[#6B7280]">
                          ({result.results.length})
                        </span>
                      </h2>
                      {category && (
                        <Badge variant="blue">
                          {prettyCategoryLabel(category)}
                        </Badge>
                      )}
                      {parseMaxPriceValue(maxPrice) != null && (
                        <Badge variant="amber">
                          <span className="font-mono">
                            ≤ {formatPrice(parseMaxPriceValue(maxPrice))}
                          </span>
                        </Badge>
                      )}
                    </div>
                    <Link
                      to="/products"
                      className="inline-flex items-center gap-1 text-sm font-medium text-[#111315] hover:underline"
                    >
                      Browse all
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                  <ProductGrid
                    products={result.results}
                    loading={isLoading}
                    showScore
                  />
                </div>
              ) : null}
            </div>
          )}
        </div>
      </section>

      {/* SHOP BY CATEGORY — CLEAN STUDIO TILES */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#111315] sm:text-3xl">
              Shop by category
            </h2>
            <p className="mt-1 text-sm text-[#6B7280]">
              Explore curated hardware lines with live inventory counts.
            </p>
          </div>
          <Link
            to="/products"
            className="hidden items-center gap-1.5 text-sm font-medium text-[#111315] hover:underline sm:inline-flex"
          >
            View full catalog
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {displayCategories.map((item) => (
            <Link
              key={item.category}
              to={`/products?category=${encodeURIComponent(item.category)}`}
              className="group flex flex-col justify-between rounded-2xl bg-[#F5F5F7] p-5 transition-colors duration-200 hover:bg-[#ECEEF1]"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white shadow-xs">
                  <CategoryIcon category={item.category} />
                </div>
                <ArrowUpRight
                  className="h-4 w-4 text-[#9CA3AF] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#111315]"
                  strokeWidth={1.75}
                />
              </div>

              <div className="mt-8">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-[#111315]">
                    {item.label}
                  </h3>
                  {item.count !== null && (
                    <span className="font-mono text-xs text-[#6B7280]">
                      {item.count.toLocaleString()}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[#6B7280]">{item.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED HARDWARE GRID (WHEN BACKEND RETURNS PRODUCTS) */}
      {(loadingFeatured || featuredProducts.length > 0) && (
        <section className="border-t border-[#E5E7EB]/80 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[#111315] sm:text-3xl">
                  Top-rated hardware
                </h2>
                <p className="mt-1 text-sm text-[#6B7280]">
                  Highest-rated devices currently indexed in the catalog.
                </p>
              </div>
              <Link to="/products">
                <Button variant="secondary" size="sm">
                  All products
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>

            <ProductGrid
              products={featuredProducts}
              loading={loadingFeatured}
              skeletonCount={4}
            />
          </div>
        </section>
      )}

      {/* MINIMAL EDITORIAL CALLOUT */}
      <section className="border-t border-[#E5E7EB]/80 bg-[#FAFAFB]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 rounded-3xl bg-[#111315] p-8 text-white sm:p-12 lg:grid-cols-12 lg:items-center">
            <div className="space-y-3 lg:col-span-8">
              <p className="font-mono text-xs tracking-wider text-[#9CA3AF] uppercase">
                Grounded AI Assistant
              </p>
              <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                Unsure which device fits your workflow?
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-[#D1D5DB]">
                Compare specs, check USB-C power delivery compatibility, or narrow down laptops under your budget with direct links to verified catalog listings.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
              <Button
                variant="secondary"
                size="lg"
                onClick={() => openDrawer()}
                className="border-white bg-white text-[#111315] hover:bg-[#F3F4F6]"
              >
                Ask AI Assistant
              </Button>
              <Link to="/status">
                <Button
                  variant="ghost"
                  size="lg"
                  className="border border-white/20 text-white hover:bg-white/10 hover:text-white"
                >
                  System status
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

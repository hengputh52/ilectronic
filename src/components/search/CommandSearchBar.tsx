import { useEffect, useState } from 'react'
import { ArrowRight, Loader2, Search, Sparkles, X } from 'lucide-react'
import { classifyQuery } from '../../lib/api'
import { formatConfidence } from '../../lib/format'
import type { ClassifyResponse, RetrievalMethod } from '../../types/api'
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

interface CommandSearchBarProps {
  query: string
  onQueryChange: (val: string) => void
  method: RetrievalMethod
  onMethodChange: (method: RetrievalMethod) => void
  onSubmit: (submittedQuery: string, method: RetrievalMethod) => void
  isLoading?: boolean
  enableLiveClassify?: boolean
}

export function CommandSearchBar({
  query,
  onQueryChange,
  method,
  onMethodChange,
  onSubmit,
  isLoading = false,
  enableLiveClassify = true,
}: CommandSearchBarProps) {
  const [livePreview, setLivePreview] = useState<ClassifyResponse | null>(null)
  const [classifying, setClassifying] = useState(false)

  const trimmedQuery = query.trim()
  const showLivePreview = trimmedQuery.length >= 3 ? livePreview : null
  const showClassifying = trimmedQuery.length >= 3 && classifying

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
    onSubmit(trimmedQuery, method)
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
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
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder='Search hardware ("sony wh-1000xm5") or ask a question...'
              aria-label="Search electronics or ask AI Assistant"
              className="h-11 w-full bg-transparent pr-8 pl-3 text-sm text-[#111315] placeholder:text-[#9CA3AF] focus:outline-none sm:text-[15px]"
            />
            {query && (
              <button
                type="button"
                onClick={() => onQueryChange('')}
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

      {/* Clean Secondary Row: Live Intent Preview + Method Switcher + Quick Prompts */}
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

          {!showClassifying &&
            !showLivePreview &&
            SAMPLE_QUERIES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  onQueryChange(sample)
                  onSubmit(sample, method)
                }}
                className="cursor-pointer rounded-full border border-[#E5E7EB] bg-[#FAFAFB] px-3 py-1 text-xs text-[#4B5563] transition-colors hover:border-[#9CA3AF] hover:bg-white hover:text-[#111315]"
              >
                {sample}
              </button>
            ))}
        </div>

        {/* Minimal Segmented Retrieval Selector */}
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
  )
}

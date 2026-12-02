import { ArrowLeftRight, Check } from 'lucide-react'
import { formatConfidence, formatLatency } from '../../lib/format'
import type { IntentLabel, RetrievalMethod } from '../../types/api'
import { Badge } from '../ui/Badge'

const METHODS: RetrievalMethod[] = ['hybrid', 'bm25', 'tfidf', 'dense']

interface IntentTelemetryBarProps {
  intent: IntentLabel
  confidence: number
  lowConfidence?: boolean
  route: 'retrieval' | 'rag'
  method: RetrievalMethod
  latencyMs?: number
  onMethodSwitch?: (method: RetrievalMethod) => void
  onWrongRoute?: () => void
  feedbackSubmitted?: boolean
  switchingRoute?: boolean
}

export function IntentTelemetryBar({
  intent,
  confidence,
  lowConfidence = false,
  route,
  method,
  latencyMs,
  onMethodSwitch,
  onWrongRoute,
  feedbackSubmitted = false,
  switchingRoute = false,
}: IntentTelemetryBarProps) {
  const isRag = route === 'rag'

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FAFAFB] px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
      {/* Subtle ML Readout Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={intent === 'info' ? 'blue' : 'dark'} dot>
          {intent === 'info' ? 'Info · RAG' : 'Search · IR'}
        </Badge>

        <Badge variant={lowConfidence ? 'warning' : 'neutral'}>
          <span className="font-mono">Conf {formatConfidence(confidence)}</span>
        </Badge>

        <span className="font-mono text-xs text-[#6B7280]">
          {isRag ? 'Route: RAG' : `Route: ${method.toUpperCase()}`} ·{' '}
          {formatLatency(latencyMs)}
        </span>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        {!isRag && onMethodSwitch && (
          <div className="inline-flex items-center rounded-full border border-[#E5E7EB] bg-white p-0.5">
            {METHODS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onMethodSwitch(m)}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium uppercase transition-colors ${
                  method === m
                    ? 'bg-[#111315] text-white'
                    : 'text-[#6B7280] hover:text-[#111315]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        )}

        {onWrongRoute && (
          <button
            type="button"
            disabled={switchingRoute}
            onClick={onWrongRoute}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#4B5563] transition-colors hover:border-[#9CA3AF] hover:text-[#111315] disabled:opacity-50"
          >
            {feedbackSubmitted ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#059669]" strokeWidth={2} />
                <span className="text-[#047857]">Reported &amp; switched</span>
              </>
            ) : (
              <>
                <ArrowLeftRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>
                  {switchingRoute
                    ? 'Switching...'
                    : `Wrong route? Switch to ${isRag ? 'Search' : 'AI Assistant'}`}
                </span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  )
}

import { CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react'
import type { AdvisorMessage } from '../../context/chatContextDef'
import { formatLatency } from '../../lib/format'
import { Badge } from '../ui/Badge'
import { CitedProductStrip } from './CitedProductStrip'
import { MarkdownAnswer } from './MarkdownAnswer'

interface MessageBubbleProps {
  message: AdvisorMessage
  compact?: boolean
  onSelectProduct?: () => void
}

export function MessageBubble({
  message,
  compact = false,
  onSelectProduct,
}: MessageBubbleProps) {
  const isUser = message.role === 'user'

  if (isUser) {
    return (
      <div className="flex flex-col items-end gap-1.5">
        <div className="max-w-[85%] rounded-3xl rounded-br-md bg-[#111315] px-5 py-3 text-[14.5px] leading-relaxed text-white sm:max-w-[70%]">
          <p className="whitespace-pre-line">{message.content}</p>
        </div>
        <span className="px-1 text-[11px] text-[#9CA3AF]">
          {message.timestamp}
        </span>
      </div>
    )
  }

  const isStreaming = Boolean(message.isStreaming)
  const hasContent = message.content.trim().length > 0

  return (
    <div className="flex w-full flex-col gap-3">
      {/* Editorial AI Header */}
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F3F4F6] text-[#111315]">
          <Sparkles
            className={`h-3.5 w-3.5 ${isStreaming ? 'animate-pulse' : ''}`}
            strokeWidth={1.75}
          />
        </span>
        <span className="text-sm font-semibold text-[#111315]">AI Assistant</span>
        {isStreaming ? (
          <Badge variant="blue" dot>
            Streaming
          </Badge>
        ) : message.used_fallback ? (
          <Badge variant="warning">
            <ShieldAlert className="h-3 w-3" strokeWidth={1.75} />
            Catalog Fallback
          </Badge>
        ) : (
          message.grounded !== undefined && (
            <Badge variant={message.grounded ? 'emerald' : 'warning'}>
              {message.grounded ? (
                <>
                  <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                  Grounded
                </>
              ) : (
                <>
                  <ShieldAlert className="h-3 w-3" strokeWidth={1.75} />
                  Unverified
                </>
              )}
            </Badge>
          )
        )}
        {!isStreaming && message.latency_ms !== undefined && (
          <span className="font-mono text-[11px] text-[#9CA3AF]">
            {formatLatency(message.latency_ms)}
          </span>
        )}
      </div>

      {/* Editorial Answer Copy + Full-Width Single-Row Product Cards */}
      <div className="pl-0 sm:pl-9.5">
        {hasContent ? (
          <MarkdownAnswer
            content={message.content}
            compact={compact}
            isStreaming={isStreaming}
            className="max-w-3xl"
          />
        ) : isStreaming ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#FAFAFB] px-4 py-2 text-xs font-medium text-[#4B5563]">
            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#111315]" />
            Searching catalog &amp; generating grounded answer...
          </div>
        ) : null}

        {message.retrieved_products && message.retrieved_products.length > 0 && (
          <CitedProductStrip
            products={message.retrieved_products}
            compact={compact}
            onSelectProduct={onSelectProduct}
          />
        )}
      </div>
    </div>
  )
}

import { Fragment } from 'react'
import { CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react'
import type { AdvisorMessage } from '../../context/chatContextDef'
import { formatLatency } from '../../lib/format'
import { Badge } from '../ui/Badge'
import { CitedProductStrip } from './CitedProductStrip'

interface MessageBubbleProps {
  message: AdvisorMessage
  compact?: boolean
  onSelectProduct?: () => void
}

function renderFormattedText(content: string) {
  const lines = content.split('\n')

  return lines.map((line, lineIdx) => {
    const trimmed = line.trim()
    if (!trimmed) {
      return <div key={lineIdx} className="h-2" />
    }

    const isBullet = /^[-*•]\s+/.test(trimmed)
    const cleanLine = isBullet ? trimmed.replace(/^[-*•]\s+/, '') : line

    const parts = cleanLine.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
    const renderedParts = parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-semibold text-[#111315]">
            {part.slice(2, -2)}
          </strong>
        )
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={i}
            className="rounded-md bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-xs text-[#111315]"
          >
            {part.slice(1, -1)}
          </code>
        )
      }
      return <Fragment key={i}>{part}</Fragment>
    })

    if (isBullet) {
      return (
        <div key={lineIdx} className="flex items-start gap-2.5 pl-1">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#111315]/50" />
          <span className="flex-1">{renderedParts}</span>
        </div>
      )
    }

    return (
      <p key={lineIdx} className="leading-relaxed">
        {renderedParts}
      </p>
    )
  })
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

  return (
    <div className="flex w-full flex-col gap-3">
      {/* Editorial AI Header */}
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F3F4F6] text-[#111315]">
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
        </span>
        <span className="text-sm font-semibold text-[#111315]">AI Assistant</span>
        {message.grounded !== undefined && (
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
        )}
        {message.latency_ms !== undefined && (
          <span className="font-mono text-[11px] text-[#9CA3AF]">
            {formatLatency(message.latency_ms)}
          </span>
        )}
      </div>

      {/* Editorial Answer Copy + Full-Width Single-Row Product Cards */}
      <div className="pl-0 sm:pl-9.5">
        <div className="max-w-3xl space-y-2 text-[15px] leading-relaxed text-[#1F2937]">
          {renderFormattedText(message.content)}
        </div>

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

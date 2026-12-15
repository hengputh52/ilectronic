import { ArrowRight, CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useChat } from '../../context/chatContextDef'
import type { Product } from '../../types/api'
import { CitedProductStrip } from '../chat/CitedProductStrip'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Panel } from '../ui/Panel'

interface InlineRagPanelProps {
  query: string
  answer: string
  grounded?: boolean
  retrievedProducts: Product[]
  latencyMs?: number
  conversationId?: string | null
}

export function InlineRagPanel({
  query,
  answer,
  grounded,
  retrievedProducts,
  latencyMs,
  conversationId,
}: InlineRagPanelProps) {
  const { seedFromInlineRag, openDrawer } = useChat()
  const navigate = useNavigate()

  const handleContinueInChat = (fullPage: boolean) => {
    seedFromInlineRag({
      query,
      answer,
      retrieved_products: retrievedProducts,
      grounded,
      latency_ms: latencyMs,
      conversation_id: conversationId,
    })
    if (fullPage) {
      navigate('/chat')
    } else {
      openDrawer()
    }
  }

  return (
    <div className="space-y-8">
      <Panel className="overflow-hidden shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#FAFAFB] px-6 py-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-[#111315]" strokeWidth={1.75} />
            <span className="font-display text-sm font-semibold text-[#111315]">
              AI Assistant
            </span>
            {grounded !== undefined && (
              <Badge variant={grounded ? 'emerald' : 'warning'}>
                {grounded ? (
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
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleContinueInChat(false)}
            >
              Open drawer
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleContinueInChat(true)}
            >
              Continue chat
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Button>
          </div>
        </div>

        <div className="p-6">
          <p className="text-[15px] leading-relaxed text-[#1F2937] whitespace-pre-line">
            {answer}
          </p>
        </div>
      </Panel>

      {retrievedProducts.length > 0 && (
        <CitedProductStrip products={retrievedProducts} />
      )}
    </div>
  )
}

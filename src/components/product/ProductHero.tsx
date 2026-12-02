import { ExternalLink, MessageSquare, Star } from 'lucide-react'
import { useChat } from '../../context/chatContextDef'
import { formatPrice } from '../../lib/format'
import type { Product } from '../../types/api'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { SafeProductImage } from '../ui/SafeProductImage'

interface ProductHeroProps {
  product: Product
}

export function ProductHero({ product }: ProductHeroProps) {
  const { openDrawer } = useChat()

  const handleAskAdvisor = () => {
    openDrawer(
      `Tell me about "${product.title}" (ID: ${product.product_id}). What are its strengths, tradeoffs, and best alternatives?`
    )
  }

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
      {/* Left: Studio Product Gallery Pedestal */}
      <div className="space-y-3 lg:col-span-6">
        <div className="overflow-hidden rounded-3xl bg-[#F5F5F7]">
          <SafeProductImage
            src={product.image_url}
            alt={product.title}
            category={product.category}
            className="aspect-square w-full bg-transparent"
            paddingClassName="p-10"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#6B7280]">
          <span className="font-mono">ID: {product.product_id}</span>
          {product.source_url && (
            <a
              href={product.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#111315] hover:underline"
            >
              Original listing
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
            </a>
          )}
        </div>
      </div>

      {/* Right: Product Info & CTA */}
      <div className="space-y-6 lg:col-span-6 lg:pt-2">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {product.brand && <Badge variant="dark">{product.brand}</Badge>}
            {product.category && (
              <Badge variant="neutral" className="capitalize">
                {product.category.replace(/[_-]+/g, ' ')}
              </Badge>
            )}
            {product.rating != null && (
              <Badge variant="neutral">
                <Star
                  className="h-3 w-3 fill-[#111315] text-[#111315]"
                  strokeWidth={1.5}
                />
                {product.rating.toFixed(1)}
                {product.review_count != null
                  ? ` (${product.review_count})`
                  : ''}
              </Badge>
            )}
          </div>

          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111315] sm:text-4xl">
            {product.title}
          </h1>

          <div className="pt-1 font-mono text-3xl font-semibold text-[#111315]">
            {formatPrice(product.price)}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button
            variant="primary"
            size="lg"
            onClick={handleAskAdvisor}
            className="w-full sm:w-auto"
          >
            <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
            Ask AI Assistant About This Device
          </Button>
          {product.source_url && (
            <a
              href={product.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-6 text-sm font-medium text-[#111315] transition-colors hover:border-[#9CA3AF] hover:bg-[#F9FAFB] sm:w-auto"
            >
              View source
              <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
            </a>
          )}
        </div>

        <div className="space-y-2 border-t border-[#E5E7EB] pt-6">
          <h2 className="text-xs font-semibold tracking-wide text-[#6B7280] uppercase">
            Overview
          </h2>
          <p className="text-[15px] leading-relaxed text-[#374151] whitespace-pre-line">
            {product.description ||
              'No extended description is available for this listing. Use the AI Assistant above to ask about specs or similar alternatives.'}
          </p>
        </div>
      </div>
    </div>
  )
}

import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import {
  encodeProductId,
  formatCategoryLabel,
  formatPrice,
  formatScore,
} from '../../lib/format'
import type { Product } from '../../types/api'
import { SafeProductImage } from '../ui/SafeProductImage'

interface ProductCardProps {
  product: Product
  showScore?: boolean
}

export function ProductCard({ product, showScore = false }: ProductCardProps) {
  const scoreLabel = showScore
    ? formatScore(product.score ?? product.relevance_score)
    : null

  return (
    <Link
      to={`/products/${encodeProductId(product.product_id)}`}
      className="group flex flex-col focus-visible:outline-none"
    >
      {/* Studio Image Pedestal */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#F5F5F7] transition-colors duration-200 group-hover:bg-[#EFEFF2]">
        <SafeProductImage
          src={product.image_url}
          alt={product.title}
          category={product.category}
          className="h-full w-full bg-transparent"
          imgClassName="group-hover:scale-[1.04]"
        />

        {scoreLabel && (
          <span className="absolute top-3 right-3 rounded-full bg-white/90 px-2.5 py-1 font-mono text-[11px] font-medium text-[#111315] shadow-xs backdrop-blur-xs">
            {scoreLabel} match
          </span>
        )}
      </div>

      {/* Minimal Metadata */}
      <div className="mt-3.5 flex flex-1 flex-col px-0.5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
          <span className="truncate font-medium">
            {product.brand || formatCategoryLabel(product.category).toLowerCase()}
          </span>
          {product.category && product.brand && (
            <span className="shrink-0 capitalize text-[#9CA3AF]">
              {product.category.replace(/[_-]+/g, ' ')}
            </span>
          )}
        </div>

        <h3 className="mt-1 line-clamp-2 text-[15px] font-medium leading-snug text-[#111315] transition-colors group-hover:text-[#374151]">
          {product.title}
        </h3>

        <div className="mt-2.5 flex items-center justify-between gap-2 pt-0.5">
          <span className="font-mono text-sm font-semibold text-[#111315]">
            {formatPrice(product.price)}
          </span>

          {product.rating != null && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563]">
              <Star
                className="h-3.5 w-3.5 fill-[#111315] text-[#111315]"
                strokeWidth={1.5}
              />
              {product.rating.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}

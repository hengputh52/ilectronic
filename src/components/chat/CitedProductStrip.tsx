import { Link } from 'react-router-dom'
import { ArrowUpRight, Star } from 'lucide-react'
import {
  encodeProductId,
  formatCategoryLabel,
  formatPrice,
  formatScore,
} from '../../lib/format'
import type { Product } from '../../types/api'
import { SafeProductImage } from '../ui/SafeProductImage'

interface CitedProductStripProps {
  products: Product[]
  compact?: boolean
  onSelectProduct?: () => void
}

export function CitedProductStrip({
  products,
  compact = false,
  onSelectProduct,
}: CitedProductStripProps) {
  if (!products.length) return null

  return (
    <div className="mt-5 max-w-3xl space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-[#6B7280]">
          <span className="text-[#111315]">Recommended devices</span>
          <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 font-mono text-[11px] text-[#4B5563]">
            {products.length}
          </span>
        </div>
      </div>

      {/* Single-Column Stack of Large Product Cards */}
      <div className="flex flex-col gap-3">
        {products.map((product, index) => {
          const scoreLabel = formatScore(product.score ?? product.relevance_score)

          return (
            <Link
              key={product.product_id}
              to={`/products/${encodeProductId(product.product_id)}`}
              onClick={onSelectProduct}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white transition-all duration-200 hover:border-[#9CA3AF] hover:shadow-[0_10px_28px_rgba(17,19,21,0.06)] focus-visible:outline-none sm:flex-row"
            >
              {/* Left Studio Image Frame */}
              <div
                className={`relative shrink-0 overflow-hidden bg-[#F5F5F7] ${
                  compact
                    ? 'h-36 w-full sm:h-auto sm:w-32'
                    : 'h-48 w-full sm:h-auto sm:w-44 md:w-52'
                }`}
              >
                <SafeProductImage
                  src={product.image_url}
                  alt={product.title}
                  category={product.category}
                  className="h-full w-full bg-transparent"
                  paddingClassName={compact ? 'p-3' : 'p-4'}
                  imgClassName="group-hover:scale-[1.04]"
                />

                <span className="absolute top-2.5 left-2.5 rounded-full bg-[#111315]/90 px-2 py-0.5 font-mono text-[10.5px] font-medium text-white backdrop-blur-xs">
                  #{index + 1}
                </span>
              </div>

              {/* Right Content */}
              <div
                className={`flex min-w-0 flex-1 flex-col justify-between ${
                  compact ? 'p-3.5' : 'p-4 sm:p-5'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[#374151] capitalize">
                        {product.brand ||
                          formatCategoryLabel(product.category).toLowerCase()}
                      </span>
                      {product.category && product.brand && (
                        <span className="text-[#9CA3AF] capitalize">
                          · {product.category.replace(/[_-]+/g, ' ')}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {scoreLabel && (
                        <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 font-mono text-[11px] font-medium text-[#111315]">
                          {scoreLabel} match
                        </span>
                      )}
                      {product.rating != null && (
                        <span className="inline-flex items-center gap-0.5 font-medium text-[#111315]">
                          <Star
                            className="h-3.5 w-3.5 fill-[#111315] text-[#111315]"
                            strokeWidth={1.5}
                          />
                          {product.rating.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </div>

                  <h4
                    className={`mt-1.5 line-clamp-2 font-medium leading-snug text-[#111315] group-hover:text-black ${
                      compact ? 'text-sm' : 'text-[15.5px]'
                    }`}
                  >
                    {product.title}
                  </h4>

                  {!compact && product.description && (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6B7280]">
                      {product.description}
                    </p>
                  )}
                </div>

                <div className="mt-3.5 flex items-center justify-between border-t border-[#F3F4F6] pt-3">
                  <span
                    className={`font-mono font-semibold text-[#111315] ${
                      compact ? 'text-base' : 'text-lg'
                    }`}
                  >
                    {formatPrice(product.price)}
                  </span>

                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563] transition-colors group-hover:text-[#111315]">
                    View specs
                    <ArrowUpRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      strokeWidth={1.75}
                    />
                  </span>
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

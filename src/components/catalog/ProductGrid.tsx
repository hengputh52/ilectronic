import { SearchX } from 'lucide-react'
import type { Product } from '../../types/api'
import { ProductCardSkeleton } from '../ui/Skeleton'
import { ProductCard } from './ProductCard'

interface ProductGridProps {
  products: Product[]
  loading?: boolean
  skeletonCount?: number
  showScore?: boolean
  emptyTitle?: string
  emptyDescription?: string
  columnsClassName?: string
}

export function ProductGrid({
  products,
  loading = false,
  skeletonCount = 8,
  showScore = false,
  emptyTitle = 'No products found',
  emptyDescription = 'Try adjusting your search terms, clearing active filters, or switching retrieval engines.',
  columnsClassName = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
}: ProductGridProps) {
  if (loading) {
    return (
      <div className={`grid gap-x-6 gap-y-10 ${columnsClassName}`}>
        {Array.from({ length: skeletonCount }).map((_, idx) => (
          <ProductCardSkeleton key={idx} />
        ))}
      </div>
    )
  }

  if (!products.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E5E7EB] bg-[#FAFAFB] px-6 py-16 text-center">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-xs">
          <SearchX className="h-5 w-5 text-[#6B7280]" strokeWidth={1.6} />
        </div>
        <p className="font-display text-base font-semibold text-[#111315]">
          {emptyTitle}
        </p>
        <p className="mt-1 max-w-md text-sm text-[#6B7280]">
          {emptyDescription}
        </p>
      </div>
    )
  }

  return (
    <div className={`grid gap-x-6 gap-y-10 ${columnsClassName}`}>
      {products.map((product) => (
        <ProductCard
          key={product.product_id}
          product={product}
          showScore={showScore}
        />
      ))}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { searchProducts } from '../../lib/api'
import type { Product } from '../../types/api'
import { ProductGrid } from '../catalog/ProductGrid'

interface RelatedProductsProps {
  currentProductId: string
  queryTitle: string
}

export function RelatedProducts({
  currentProductId,
  queryTitle,
}: RelatedProductsProps) {
  const [related, setRelated] = useState<Product[]>([])
  const [loadedForId, setLoadedForId] = useState<string | null>(null)
  const loading = loadedForId !== currentProductId

  useEffect(() => {
    let active = true

    searchProducts({
      query: queryTitle,
      method: 'hybrid',
      top_k: 5,
    })
      .then((res) => {
        if (!active) return
        const filtered = res.results
          .filter((item) => item.product_id !== currentProductId)
          .slice(0, 4)
        setRelated(filtered)
        setLoadedForId(currentProductId)
      })
      .catch(() => {
        if (active) {
          setRelated([])
          setLoadedForId(currentProductId)
        }
      })

    return () => {
      active = false
    }
  }, [currentProductId, queryTitle])

  if (!loading && related.length === 0) return null

  return (
    <section className="space-y-6 border-t border-[#E5E7EB] pt-12">
      <div className="space-y-1">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-[#111315]">
          Similar devices
        </h2>
        <p className="text-sm text-[#6B7280]">
          Related hardware matched via hybrid retrieval.
        </p>
      </div>
      <ProductGrid
        products={related}
        loading={loading}
        skeletonCount={4}
        showScore
      />
    </section>
  )
}

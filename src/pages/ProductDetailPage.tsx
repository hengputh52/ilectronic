import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ProductHero } from '../components/product/ProductHero'
import { RelatedProducts } from '../components/product/RelatedProducts'
import { SpecTable } from '../components/product/SpecTable'
import { OfflineBanner } from '../components/ui/OfflineBanner'
import { Skeleton } from '../components/ui/Skeleton'
import { getProductById } from '../lib/api'
import { decodeProductId } from '../lib/format'
import type { Product } from '../types/api'

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const decodedId = id ? decodeProductId(id) : ''

  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadProduct = useCallback(async () => {
    if (!decodedId) return
    setLoading(true)
    setError(null)
    try {
      const data = await getProductById(decodedId)
      setProduct(data)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load product details.'
      )
      setProduct(null)
    } finally {
      setLoading(false)
    }
  }, [decodedId])

  useEffect(() => {
    if (!decodedId) return
    const timer = window.setTimeout(() => {
      loadProduct()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [decodedId, loadProduct])

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div>
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B7280] transition-colors hover:text-[#111315]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Back to catalog
        </Link>
      </div>

      {error && (
        <OfflineBanner
          message={error}
          onRetry={loadProduct}
          retrying={loading}
        />
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Skeleton className="aspect-square w-full rounded-3xl" />
          </div>
          <div className="space-y-4 lg:col-span-6">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-12 w-60 rounded-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        </div>
      ) : product ? (
        <>
          <ProductHero product={product} />
          <SpecTable specs={product.specs} />
          <RelatedProducts
            currentProductId={product.product_id}
            queryTitle={product.title}
          />
        </>
      ) : null}
    </div>
  )
}

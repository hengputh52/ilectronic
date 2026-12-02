import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SlidersHorizontal } from 'lucide-react'
import {
  FilterSidebar,
  type CatalogFilterState,
} from '../components/catalog/FilterSidebar'
import { Pagination } from '../components/catalog/Pagination'
import { ProductGrid } from '../components/catalog/ProductGrid'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { OfflineBanner } from '../components/ui/OfflineBanner'
import { getCategories, getProducts } from '../lib/api'
import type { CategoryFacet, ProductListResponse, SortOption } from '../types/api'

const PAGE_SIZE = 20

function prettyTitle(category: string) {
  return category
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)
  const [categories, setCategories] = useState<CategoryFacet[]>([])
  const [data, setData] = useState<ProductListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const filters: CatalogFilterState = {
    category: searchParams.get('category') ?? '',
    brand: searchParams.get('brand') ?? '',
    minPrice: searchParams.get('min_price') ?? '',
    maxPrice: searchParams.get('max_price') ?? '',
    sort: (searchParams.get('sort') as SortOption) || 'default',
  }

  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)

  const updateFilters = (patch: Partial<CatalogFilterState>) => {
    const next = { ...filters, ...patch }
    const params = new URLSearchParams()
    if (next.category) params.set('category', next.category)
    if (next.brand.trim()) params.set('brand', next.brand.trim())
    if (next.minPrice.trim()) params.set('min_price', next.minPrice.trim())
    if (next.maxPrice.trim()) params.set('max_price', next.maxPrice.trim())
    if (next.sort && next.sort !== 'default') params.set('sort', next.sort)
    params.set('page', '1')
    setSearchParams(params, { replace: true })
  }

  const resetFilters = () => {
    setSearchParams({}, { replace: true })
  }

  const handlePageChange = (nextPage: number) => {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(nextPage))
    setSearchParams(params)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const fetchCatalog = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await getProducts({
        category: filters.category || undefined,
        brand: filters.brand.trim() || undefined,
        min_price: filters.minPrice ? Number(filters.minPrice) : undefined,
        max_price: filters.maxPrice ? Number(filters.maxPrice) : undefined,
        sort: filters.sort,
        page,
        page_size: PAGE_SIZE,
      })
      setData(res)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load product catalog.'
      )
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [
    filters.category,
    filters.brand,
    filters.minPrice,
    filters.maxPrice,
    filters.sort,
    page,
  ])

  useEffect(() => {
    let active = true
    getCategories()
      .then((facets) => {
        if (active) setCategories(facets)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchCatalog()
    }, 120)
    return () => window.clearTimeout(timer)
  }, [fetchCatalog])

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 border-b border-[#E5E7EB] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111315] sm:text-4xl">
            {filters.category ? prettyTitle(filters.category) : 'All Electronics'}
          </h1>
          <p className="text-sm text-[#6B7280]">
            Browse verified hardware with instant category, brand, and price filtering.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {data && (
            <Badge variant="neutral">
              <span className="font-mono">{data.total.toLocaleString()}</span> items
            </Badge>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
            Filters
          </Button>
        </div>
      </div>

      {error && (
        <OfflineBanner
          className="mb-8"
          message={error}
          onRetry={fetchCatalog}
          retrying={loading}
        />
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <FilterSidebar
            categories={categories}
            filters={filters}
            onChange={updateFilters}
            onReset={resetFilters}
            mobileOpen={mobileFilterOpen}
            onCloseMobile={() => setMobileFilterOpen(false)}
          />
        </div>

        <div className="space-y-10 lg:col-span-9">
          <ProductGrid
            products={data?.items ?? []}
            loading={loading}
            skeletonCount={9}
            columnsClassName="grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
          />

          {data && (
            <Pagination
              page={data.page}
              pageSize={data.page_size}
              total={data.total}
              totalPages={data.total_pages}
              onPageChange={handlePageChange}
            />
          )}
        </div>
      </div>
    </div>
  )
}

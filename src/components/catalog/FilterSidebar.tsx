import { SlidersHorizontal, X } from 'lucide-react'
import type { CategoryFacet, SortOption } from '../../types/api'
import { Button } from '../ui/Button'

export interface CatalogFilterState {
  category: string
  brand: string
  minPrice: string
  maxPrice: string
  sort: SortOption
}

interface FilterSidebarProps {
  categories: CategoryFacet[]
  filters: CatalogFilterState
  onChange: (next: Partial<CatalogFilterState>) => void
  onReset: () => void
  mobileOpen?: boolean
  onCloseMobile?: () => void
}

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'default', label: 'Featured' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating_desc', label: 'Highest Rated' },
]

function prettyCategory(cat: string): string {
  return cat
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export function FilterSidebar({
  categories,
  filters,
  onChange,
  onReset,
  mobileOpen = false,
  onCloseMobile,
}: FilterSidebarProps) {
  const hasActiveFilters = Boolean(
    filters.category ||
      filters.brand.trim() ||
      filters.minPrice.trim() ||
      filters.maxPrice.trim() ||
      filters.sort !== 'default'
  )

  const content = (
    <div className="flex h-full flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3.5">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#111315]">
          <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
          <span>Filters</span>
        </div>
        <div className="flex items-center gap-3">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="cursor-pointer text-xs font-medium text-[#4B5563] underline-offset-2 hover:text-[#111315] hover:underline"
            >
              Clear all
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close filters"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] text-[#6B7280] lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Sort */}
      <div className="space-y-2">
        <label
          htmlFor="catalog-sort"
          className="block text-xs font-medium text-[#6B7280]"
        >
          Sort by
        </label>
        <select
          id="catalog-sort"
          value={filters.sort}
          onChange={(e) => onChange({ sort: e.target.value as SortOption })}
          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#111315] focus:border-[#111315]/40 focus:outline-none"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Brand */}
      <div className="space-y-2">
        <label
          htmlFor="catalog-brand"
          className="block text-xs font-medium text-[#6B7280]"
        >
          Brand
        </label>
        <input
          id="catalog-brand"
          type="text"
          value={filters.brand}
          onChange={(e) => onChange({ brand: e.target.value })}
          placeholder="Sony, Apple, Anker..."
          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#111315] placeholder:text-[#9CA3AF] focus:border-[#111315]/40 focus:outline-none"
        />
      </div>

      {/* Price Range */}
      <div className="space-y-2">
        <span className="block text-xs font-medium text-[#6B7280]">
          Price range (USD)
        </span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            value={filters.minPrice}
            onChange={(e) => onChange({ minPrice: e.target.value })}
            placeholder="Min $"
            aria-label="Minimum price"
            className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 font-mono text-xs text-[#111315] placeholder:text-[#9CA3AF] focus:border-[#111315]/40 focus:outline-none"
          />
          <input
            type="number"
            min="0"
            value={filters.maxPrice}
            onChange={(e) => onChange({ maxPrice: e.target.value })}
            placeholder="Max $"
            aria-label="Maximum price"
            className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 font-mono text-xs text-[#111315] placeholder:text-[#9CA3AF] focus:border-[#111315]/40 focus:outline-none"
          />
        </div>
      </div>

      {/* Categories */}
      <div className="flex-1 space-y-2 overflow-hidden">
        <div className="flex items-center justify-between text-xs font-medium text-[#6B7280]">
          <span>Category</span>
          <span className="font-mono text-[11px]">{categories.length}</span>
        </div>

        <div className="max-h-[380px] space-y-1 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => onChange({ category: '' })}
            className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors ${
              filters.category === ''
                ? 'bg-[#111315] font-medium text-white'
                : 'text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111315]'
            }`}
          >
            <span>All categories</span>
          </button>

          {categories.map((facet) => {
            const active =
              filters.category.toLowerCase() === facet.category.toLowerCase()
            return (
              <button
                key={facet.category}
                type="button"
                onClick={() =>
                  onChange({ category: active ? '' : facet.category })
                }
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors ${
                  active
                    ? 'bg-[#111315] font-medium text-white'
                    : 'text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111315]'
                }`}
              >
                <span className="truncate">{prettyCategory(facet.category)}</span>
                <span
                  className={`ml-2 shrink-0 font-mono text-xs ${
                    active ? 'text-white/75' : 'text-[#9CA3AF]'
                  }`}
                >
                  {facet.count.toLocaleString()}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {onCloseMobile && (
        <div className="pt-2 lg:hidden">
          <Button
            variant="primary"
            size="md"
            className="w-full"
            onClick={onCloseMobile}
          >
            Show results
          </Button>
        </div>
      )}
    </div>
  )

  return (
    <>
      <aside className="hidden rounded-2xl border border-[#E5E7EB] bg-[#FAFAFB] p-5 lg:sticky lg:top-24 lg:block lg:self-start">
        {content}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Catalog Filters"
        >
          <div
            className="fixed inset-0 bg-black/25 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-80 max-w-[85vw] overflow-y-auto border-r border-[#E5E7EB] bg-white p-5 shadow-xl">
            {content}
          </aside>
        </div>
      )}
    </>
  )
}

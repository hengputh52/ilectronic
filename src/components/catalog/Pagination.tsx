import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '../ui/Button'

interface PaginationProps {
  page: number
  pageSize: number
  total: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function Pagination({
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1 && total === 0) return null

  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1
  const endItem = Math.min(total, page * pageSize)

  const pageNumbers: number[] = []
  const maxVisible = 5
  let start = Math.max(1, page - 2)
  const end = Math.min(totalPages, start + maxVisible - 1)
  if (end - start + 1 < maxVisible) {
    start = Math.max(1, end - maxVisible + 1)
  }
  for (let p = start; p <= end; p++) {
    pageNumbers.push(p)
  }

  return (
    <div className="flex flex-col items-center justify-between gap-4 border-t border-[#E5E7EB] pt-6 sm:flex-row">
      <p className="text-xs text-[#6B7280]">
        Showing{' '}
        <span className="font-mono font-medium text-[#111315]">
          {startItem}–{endItem}
        </span>{' '}
        of{' '}
        <span className="font-mono font-medium text-[#111315]">
          {total.toLocaleString()}
        </span>{' '}
        products
      </p>

      <div className="flex items-center gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Prev
        </Button>

        <div className="hidden items-center gap-1 sm:flex">
          {pageNumbers.map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => onPageChange(num)}
              className={`h-9 min-w-9 cursor-pointer rounded-full px-2.5 font-mono text-xs font-medium transition-colors ${
                num === page
                  ? 'bg-[#111315] text-white'
                  : 'text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111315]'
              }`}
            >
              {num}
            </button>
          ))}
        </div>

        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </Button>
      </div>
    </div>
  )
}

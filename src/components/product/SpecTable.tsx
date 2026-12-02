import type { Product } from '../../types/api'

interface SpecTableProps {
  specs?: Product['specs']
}

export function SpecTable({ specs }: SpecTableProps) {
  const entries = specs
    ? Object.entries(specs).filter(
        ([, val]) =>
          val !== null && val !== undefined && String(val).trim() !== ''
      )
    : []

  return (
    <section className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-xl font-semibold text-[#111315]">
          Technical Specifications
        </h2>
        <span className="font-mono text-xs text-[#6B7280]">
          {entries.length} specs
        </span>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAFB] px-6 py-10 text-center text-sm text-[#6B7280]">
          No structured specifications recorded for this device.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
          <dl className="grid grid-cols-1 divide-y divide-[#E5E7EB] md:grid-cols-2 md:divide-y-0">
            {entries.map(([key, value], idx) => (
              <div
                key={key}
                className={`grid grid-cols-12 gap-4 border-b border-[#E5E7EB] px-5 py-3.5 text-sm ${
                  idx % 2 === 0 ? 'md:border-r' : ''
                }`}
              >
                <dt className="col-span-5 font-medium text-[#6B7280] capitalize">
                  {key.replace(/[_-]+/g, ' ')}
                </dt>
                <dd className="col-span-7 text-right font-mono text-xs text-[#111315] break-words md:text-left">
                  {typeof value === 'boolean'
                    ? value
                      ? 'Yes'
                      : 'No'
                    : String(value)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  )
}

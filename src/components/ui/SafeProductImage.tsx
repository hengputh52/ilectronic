import { useState } from 'react'
import { CategoryIcon } from './CategoryIcon'

interface SafeProductImageProps {
  src?: string | null
  alt: string
  category?: string | null
  className?: string
  imgClassName?: string
  paddingClassName?: string
  compact?: boolean
}

export function SafeProductImage({
  src,
  alt,
  category,
  className = '',
  imgClassName = '',
  paddingClassName = 'p-6',
  compact = false,
}: SafeProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const cleanSrc = src?.trim() || ''
  const hasValidSrc = Boolean(cleanSrc.length > 0 && failedSrc !== cleanSrc)

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-[#F5F5F7] ${className}`}
    >
      {hasValidSrc ? (
        <img
          src={cleanSrc}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(cleanSrc)}
          className={`h-full w-full object-contain mix-blend-multiply transition-transform duration-300 ease-out ${paddingClassName} ${imgClassName}`}
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-1.5 text-[#9CA3AF]">
          <CategoryIcon
            category={category}
            className={compact ? 'h-5 w-5 text-[#9CA3AF]' : 'h-8 w-8 text-[#9CA3AF]'}
            strokeWidth={1.35}
          />
          {!compact && (
            <span className="text-[11px] font-medium tracking-wide">
              No preview
            </span>
          )}
        </div>
      )}
    </div>
  )
}

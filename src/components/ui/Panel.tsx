import type { HTMLAttributes, ReactNode } from 'react'

interface PanelProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  subtle?: boolean
}

export function Panel({
  children,
  subtle = false,
  className = '',
  ...rest
}: PanelProps) {
  return (
    <div
      className={`rounded-2xl border border-[#E5E7EB] ${
        subtle ? 'bg-[#F7F7F8]' : 'bg-white'
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}

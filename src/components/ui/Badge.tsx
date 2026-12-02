import type { ReactNode } from 'react'

export type BadgeVariant = 'neutral' | 'dark' | 'blue' | 'emerald' | 'amber' | 'warning'

interface BadgeProps {
  children: ReactNode
  variant?: BadgeVariant
  dot?: boolean
  className?: string
}

const variantStyles: Record<BadgeVariant, string> = {
  neutral: 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]',
  dark: 'bg-[#111315] text-white border-[#111315]',
  blue: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  emerald: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
  amber: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  warning: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]',
}

const dotStyles: Record<BadgeVariant, string> = {
  neutral: 'bg-[#6B7280]',
  dark: 'bg-white',
  blue: 'bg-[#2563EB]',
  emerald: 'bg-[#10B981]',
  amber: 'bg-[#D97706]',
  warning: 'bg-[#EA580C]',
}

export function Badge({
  children,
  variant = 'neutral',
  dot = false,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight ${variantStyles[variant]} ${className}`}
    >
      {dot && (
        <span className={`h-1.5 w-1.5 rounded-full ${dotStyles[variant]}`} />
      )}
      {children}
    </span>
  )
}

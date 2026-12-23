export function formatPrice(price?: number | null): string {
  if (price === null || price === undefined || Number.isNaN(price)) {
    return 'N/A'
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: price % 1 === 0 ? 0 : 2,
  }).format(price)
}

export function formatConfidence(confidence?: number | null): string {
  if (confidence === null || confidence === undefined || Number.isNaN(confidence)) {
    return '--.-%'
  }
  const pct = confidence <= 1 ? confidence * 100 : confidence
  return `${pct.toFixed(1)}%`
}

export function formatLatency(ms?: number | null): string {
  if (ms === null || ms === undefined || Number.isNaN(ms)) {
    return '-- ms'
  }
  if (ms >= 1000) {
    return `${(ms / 1000).toFixed(2)}s`
  }
  return `${ms.toFixed(1)}ms`
}

export function formatCategoryLabel(category?: string | null): string {
  if (!category) return 'UNCLASSIFIED'
  return category.replace(/[_-]+/g, ' ').toUpperCase()
}

export function encodeProductId(productId: string): string {
  return encodeURIComponent(productId)
}

export function decodeProductId(encodedId: string): string {
  try {
    return decodeURIComponent(encodedId)
  } catch {
    return encodedId
  }
}

export function formatScore(score?: number | null): string | null {
  if (score === null || score === undefined || Number.isNaN(score)) return null
  if (score >= 0 && score <= 1) {
    return `${(score * 100).toFixed(0)}%`
  }
  if (score > 1 && score <= 1.5) {
    return '100%'
  }
  return score.toFixed(2)
}

export function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `cs-${crypto.randomUUID().slice(0, 8)}`
  }
  return `cs-${Math.random().toString(36).slice(2, 10)}`
}

export function formatRelativeTime(isoDate?: string | null): string {
  if (!isoDate) return ''
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return ''

  const diffMs = Date.now() - date.getTime()
  const diffSec = Math.max(0, Math.floor(diffMs / 1000))
  if (diffSec < 45) return 'Just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay === 1) return 'Yesterday'
  if (diffDay < 7) return `${diffDay}d ago`

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

export function formatMessageTimestamp(isoDate?: string | null): string {
  if (!isoDate) {
    return new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  }
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function getUserInitials(displayName?: string | null, email?: string | null): string {
  const source = (displayName ?? '').trim() || (email ?? '').trim()
  if (!source) return 'U'
  const parts = source.split(/[\s@._-]+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

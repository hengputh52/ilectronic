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
  if (score <= 1 && score >= 0) {
    return `${(score * 100).toFixed(0)}%`
  }
  return score.toFixed(2)
}

export function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `cs-${crypto.randomUUID().slice(0, 8)}`
  }
  return `cs-${Math.random().toString(36).slice(2, 10)}`
}

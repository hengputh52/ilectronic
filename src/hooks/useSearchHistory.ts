import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/authContextDef'
import {
  clearSearchHistory,
  deleteSearchHistoryItem,
  getLatestSearch,
  getSearchHistory,
} from '../lib/api'
import type { SearchHistoryItem } from '../types/api'

export function useSearchHistory(limit = 12) {
  const { isAuthenticated, user } = useAuth()
  const [items, setItems] = useState<SearchHistoryItem[]>([])
  const [latestSearch, setLatestSearch] = useState<SearchHistoryItem | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isClearing, setIsClearing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refreshHistory = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([])
      setLatestSearch(null)
      setError(null)
      return
    }

    setIsLoading(true)
    setError(null)
    try {
      const [listRes, latestRes] = await Promise.all([
        getSearchHistory({ limit, offset: 0 }),
        getLatestSearch().catch(() => null),
      ])
      setItems(listRes.items)
      setLatestSearch(latestRes ?? listRes.items[0] ?? null)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load search history.'
      )
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated, limit])

  useEffect(() => {
    if (!isAuthenticated) {
      const timer = window.setTimeout(() => {
        setItems([])
        setLatestSearch(null)
        setError(null)
      }, 0)
      return () => window.clearTimeout(timer)
    }

    let active = true
    const timer = window.setTimeout(() => {
      if (!active) return
      setIsLoading(true)
      setError(null)
      Promise.all([
        getSearchHistory({ limit, offset: 0 }),
        getLatestSearch().catch(() => null),
      ])
        .then(([listRes, latestRes]) => {
          if (!active) return
          setItems(listRes.items)
          setLatestSearch(latestRes ?? listRes.items[0] ?? null)
        })
        .catch((err) => {
          if (!active) return
          setError(
            err instanceof Error ? err.message : 'Unable to load search history.'
          )
        })
        .finally(() => {
          if (active) setIsLoading(false)
        })
    }, 0)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [isAuthenticated, user?.id, limit])

  const deleteEntry = useCallback(async (searchId: number) => {
    let remainingAfterDelete: SearchHistoryItem[] = []
    setItems((prev) => {
      remainingAfterDelete = prev.filter((entry) => entry.id !== searchId)
      return remainingAfterDelete
    })
    setLatestSearch((prev) =>
      prev?.id === searchId ? remainingAfterDelete[0] ?? null : prev
    )

    try {
      await deleteSearchHistoryItem(searchId)
      // Re-sync latest from server in case more items exist past the displayed limit
      const latest = await getLatestSearch().catch(() => null)
      setLatestSearch(latest)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to delete search item.'
      )
      await refreshHistory()
    }
  }, [refreshHistory])

  const clearAll = useCallback(async () => {
    setIsClearing(true)
    setError(null)
    try {
      await clearSearchHistory()
      setItems([])
      setLatestSearch(null)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to clear search history.'
      )
    } finally {
      setIsClearing(false)
    }
  }, [])

  return {
    items,
    latestSearch,
    isLoading,
    isClearing,
    error,
    refreshHistory,
    deleteEntry,
    clearAll,
  }
}

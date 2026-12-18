import { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Cpu,
  Database,
  Gauge,
  LogOut,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { OfflineBanner } from '../components/ui/OfflineBanner'
import { Panel } from '../components/ui/Panel'
import { Skeleton } from '../components/ui/Skeleton'
import { useAuth } from '../context/authContextDef'
import { useHealth } from '../context/healthContextDef'
import { ApiError, getAnalytics, getModelInfo } from '../lib/api'
import { formatConfidence, formatLatency } from '../lib/format'
import type { AnalyticsResponse, ModelInfoResponse } from '../types/api'

export function StatusPage() {
  const { health, isOnline, refreshHealth } = useHealth()
  const { isAuthenticated, user, logout } = useAuth()
  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null)
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [authNotice, setAuthNotice] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)

  const loadTelemetry = useCallback(async () => {
    setLoading(true)
    setError(null)
    setAuthNotice(null)
    try {
      await refreshHealth()
      const [modelRes, analyticsRes] = await Promise.allSettled([
        getModelInfo(),
        getAnalytics(),
      ])

      if (modelRes.status === 'fulfilled') {
        setModelInfo(modelRes.value)
      }

      if (analyticsRes.status === 'fulfilled') {
        setAnalytics(analyticsRes.value)
      } else {
        setAnalytics(null)
        const err = analyticsRes.reason
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          setAuthNotice(err.message || 'Admin privileges required to view analytics.')
        } else {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load ML model and analytics status.'
          )
        }
      }

      if (modelRes.status === 'rejected' && analyticsRes.status === 'fulfilled') {
        const err = modelRes.reason
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load active model metadata.'
        )
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load ML model and analytics status.'
      )
    } finally {
      setLoading(false)
    }
  }, [refreshHealth])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadTelemetry()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [loadTelemetry, isAuthenticated, user?.role])

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await logout()
    } finally {
      setSigningOut(false)
    }
  }

  const searchCount = analytics?.intent_distribution?.search ?? 0
  const infoCount = analytics?.intent_distribution?.info ?? 0
  const distTotal = searchCount + infoCount
  const searchPct = distTotal > 0 ? Math.round((searchCount / distTotal) * 100) : 50
  const infoPct = distTotal > 0 ? 100 - searchPct : 50

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#E5E7EB] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111315] sm:text-4xl">
            System Status
          </h1>
          <p className="text-sm text-[#6B7280]">
            Live overview of the ML intent classifier, catalog index, latency, and drift monitoring.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Badge variant={isOnline ? 'emerald' : 'warning'} dot>
            {isOnline ? 'Healthy' : 'Offline'}
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            onClick={loadTelemetry}
            disabled={loading}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              strokeWidth={1.75}
            />
            Refresh
          </Button>
        </div>
      </div>

      {authNotice && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FAFAFB] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]"
              strokeWidth={1.75}
            />
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-[#111315]">
                Admin Access Required for Analytics
              </p>
              <p className="text-xs text-[#4B5563]">
                {authNotice}{' '}
                {isAuthenticated
                  ? `Signed in as ${user?.email ?? 'a regular user'} (${user?.role ?? 'user'}). Sign out to access local analytics without an admin token, or promote this account to admin.`
                  : 'Sign in with an admin account to view protected analytics.'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {isAuthenticated && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleSignOut}
                disabled={signingOut}
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                {signingOut ? 'Signing out...' : 'Sign out'}
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={loadTelemetry}
              disabled={loading}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                strokeWidth={1.75}
              />
              Retry
            </Button>
          </div>
        </div>
      )}

      {error && (
        <OfflineBanner
          message={error}
          onRetry={loadTelemetry}
          retrying={loading}
        />
      )}

      {/* KPI Row */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Panel subtle className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#6B7280]">
              <span>Indexed products</span>
              <Database className="h-4 w-4 text-[#9CA3AF]" strokeWidth={1.6} />
            </div>
            <p className="mt-3 font-mono text-2xl font-semibold text-[#111315]">
              {(health?.catalog_size ?? modelInfo?.catalog_size)?.toLocaleString() ?? '--'}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">
              Model loaded: {health?.model_loaded ? 'Yes' : isOnline ? 'Checking' : '--'}
            </p>
          </Panel>

          <Panel subtle className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#6B7280]">
              <span>Mean confidence</span>
              <Gauge className="h-4 w-4 text-[#9CA3AF]" strokeWidth={1.6} />
            </div>
            <p className="mt-3 font-mono text-2xl font-semibold text-[#111315]">
              {formatConfidence(analytics?.mean_confidence)}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">
              Total queries: {analytics?.total_queries?.toLocaleString() ?? '--'}
            </p>
          </Panel>

          <Panel subtle className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#6B7280]">
              <span>Latency p50 / p95</span>
              <Activity className="h-4 w-4 text-[#9CA3AF]" strokeWidth={1.6} />
            </div>
            <p className="mt-3 font-mono text-2xl font-semibold text-[#111315]">
              {formatLatency(analytics?.latency_p50_ms)}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">
              p95: {formatLatency(analytics?.latency_p95_ms)}
            </p>
          </Panel>

          <Panel subtle className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#6B7280]">
              <span>Drift status</span>
              {analytics?.drift_detected ? (
                <AlertCircle className="h-4 w-4 text-[#EA580C]" strokeWidth={1.6} />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-[#059669]" strokeWidth={1.6} />
              )}
            </div>
            <div className="mt-3">
              <Badge variant={analytics?.drift_detected ? 'warning' : 'emerald'}>
                {analytics?.drift_status ?? (isOnline ? 'Healthy' : 'Unknown')}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-[#6B7280]">
              Feedback logged: {analytics?.feedback_count ?? 0}
            </p>
          </Panel>
        </div>
      )}

      {/* Breakdown & Model Info */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Panel className="space-y-5 p-6 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#111315]">
              Intent distribution
            </h2>
            <span className="font-mono text-xs text-[#6B7280]">
              {distTotal.toLocaleString()} queries
            </span>
          </div>

          <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
            <div
              className="h-full bg-[#111315] transition-all duration-300"
              style={{ width: `${searchPct}%` }}
            />
            <div
              className="h-full bg-[#2563EB] transition-all duration-300"
              style={{ width: `${infoPct}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#FAFAFB] p-4">
              <span className="flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
                <span className="h-2 w-2 rounded-full bg-[#111315]" />
                Search (IR)
              </span>
              <p className="mt-1.5 font-mono text-lg font-semibold text-[#111315]">
                {searchCount.toLocaleString()}{' '}
                <span className="text-xs font-normal text-[#6B7280]">
                  ({searchPct}%)
                </span>
              </p>
            </div>

            <div className="rounded-xl bg-[#FAFAFB] p-4">
              <span className="flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
                <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
                Info (RAG)
              </span>
              <p className="mt-1.5 font-mono text-lg font-semibold text-[#111315]">
                {infoCount.toLocaleString()}{' '}
                <span className="text-xs font-normal text-[#6B7280]">
                  ({infoPct}%)
                </span>
              </p>
            </div>
          </div>
        </Panel>

        <Panel className="space-y-4 p-6 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#111315]">
              <Cpu className="h-4 w-4 text-[#6B7280]" strokeWidth={1.6} />
              Active model artifact
            </h2>
            <span className="font-mono text-xs text-[#6B7280]">/model/info</span>
          </div>

          <dl className="divide-y divide-[#E5E7EB] text-sm">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#6B7280]">Classifier</dt>
              <dd className="font-mono text-xs text-[#111315]">
                {modelInfo?.classifier_type || modelInfo?.model_name || '--'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#6B7280]">Artifact</dt>
              <dd className="max-w-[60%] truncate text-right font-mono text-xs text-[#111315]">
                {modelInfo?.artifact || '--'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#6B7280]">Embedding / LLM</dt>
              <dd className="text-right font-mono text-xs text-[#111315]">
                {modelInfo?.embedding_model || modelInfo?.llm_model || '--'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#6B7280]">Index dimensions</dt>
              <dd className="text-right font-mono text-xs text-[#111315]">
                {modelInfo?.index_dimensions
                  ? typeof modelInfo.index_dimensions === 'object'
                    ? JSON.stringify(modelInfo.index_dimensions)
                    : String(modelInfo.index_dimensions)
                  : '--'}
              </dd>
            </div>
          </dl>
        </Panel>
      </div>

      {(modelInfo || analytics) && (
        <Panel className="overflow-hidden">
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between bg-[#FAFAFB] px-5 py-3.5 text-xs font-medium text-[#4B5563] hover:text-[#111315]">
              <span>Raw JSON telemetry</span>
              <span className="font-mono text-[#6B7280] group-open:hidden">
                Expand
              </span>
              <span className="hidden font-mono text-[#6B7280] group-open:inline">
                Collapse
              </span>
            </summary>
            <div className="grid grid-cols-1 gap-4 border-t border-[#E5E7EB] p-5 lg:grid-cols-2">
              <pre className="max-h-72 overflow-auto rounded-xl bg-[#F7F7F8] p-4 font-mono text-xs text-[#374151]">
                {JSON.stringify(modelInfo?.raw ?? {}, null, 2)}
              </pre>
              <pre className="max-h-72 overflow-auto rounded-xl bg-[#F7F7F8] p-4 font-mono text-xs text-[#374151]">
                {JSON.stringify(analytics?.raw ?? {}, null, 2)}
              </pre>
            </div>
          </details>
        </Panel>
      )}
    </div>
  )
}

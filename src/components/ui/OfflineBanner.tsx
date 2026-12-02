import { AlertCircle, RefreshCw } from 'lucide-react'
import { API_BASE_URL } from '../../lib/api'
import { Button } from './Button'

interface OfflineBannerProps {
  message?: string
  onRetry?: () => void
  retrying?: boolean
  className?: string
}

export function OfflineBanner({
  message,
  onRetry,
  retrying = false,
  className = '',
}: OfflineBannerProps) {
  return (
    <div
      role="alert"
      className={`flex flex-col gap-3 rounded-2xl border border-[#FED7AA] bg-[#FFF7ED] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]"
          strokeWidth={1.75}
        />
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-[#9A3412]">
            ML Backend Offline
          </p>
          <p className="text-xs text-[#9A3412]/80">
            {message ||
              `Unable to reach the catalogsearch-ml service at ${API_BASE_URL}. Start the FastAPI server and try again.`}
          </p>
        </div>
      </div>

      {onRetry && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onRetry}
          disabled={retrying}
          className="shrink-0 border-[#FDBA74] bg-white text-[#9A3412] hover:bg-[#FFEDD5]"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${retrying ? 'animate-spin' : ''}`}
            strokeWidth={1.75}
          />
          {retrying ? 'Retrying...' : 'Retry'}
        </Button>
      )}
    </div>
  )
}

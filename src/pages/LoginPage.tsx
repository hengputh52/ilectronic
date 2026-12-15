import { useEffect } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { History, MessageSquare, RotateCcw } from 'lucide-react'
import { AuthForm } from '../components/auth/AuthForm'
import { BrandLogo } from '../components/ui/BrandLogo'
import { useAuth } from '../context/authContextDef'

interface AuthLocationState {
  from?: string
  expired?: boolean
}

export function LoginPage() {
  const { isAuthenticated, sessionExpiredNotice, clearSessionExpiredNotice } =
    useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = (location.state as AuthLocationState | null) ?? null
  const redirectTo = state?.from && state.from !== '/login' ? state.from : '/'

  useEffect(() => {
    return () => {
      clearSessionExpiredNotice()
    }
  }, [clearSessionExpiredNotice])

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  const notice =
    sessionExpiredNotice ||
    (state?.expired ? 'Your session expired. Please sign in again.' : null)

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#FAFAFB] px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-[0_12px_40px_rgba(17,19,21,0.06)] lg:grid-cols-12">
        {/* Left Editorial Feature Rail */}
        <div className="hidden flex-col justify-between border-r border-[#E5E7EB] bg-[#F7F7F8] p-8 lg:col-span-5 lg:flex">
          <div className="space-y-6">
            <BrandLogo size="md" />
            <div className="space-y-2">
              <p className="font-mono text-[11px] font-medium tracking-wider text-[#6B7280] uppercase">
                Account Sync
              </p>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#111315]">
                Pick up every search and spec discussion where you left off.
              </h2>
            </div>

            <ul className="space-y-3.5 pt-2 text-xs text-[#4B5563]">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#111315]">
                  <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
                <span>
                  <strong className="block font-medium text-[#111315]">
                    Persistent AI conversations
                  </strong>
                  Reopen, rename, and continue grounded hardware advice threads.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#111315]">
                  <History className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
                <span>
                  <strong className="block font-medium text-[#111315]">
                    Search history dropdown
                  </strong>
                  One-click re-run across Hybrid, BM25, TF-IDF, and Dense queries.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#111315]">
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
                <span>
                  <strong className="block font-medium text-[#111315]">
                    Last search quick-resume
                  </strong>
                  Restore previous query, method, category, and max price in one click.
                </span>
              </li>
            </ul>
          </div>

          <p className="text-[11px] text-[#9CA3AF]">
            Want to browse first?{' '}
            <Link to="/" className="font-medium text-[#111315] hover:underline">
              Continue as guest
            </Link>
          </p>
        </div>

        {/* Right Sign In Form */}
        <div className="p-6 sm:p-10 lg:col-span-7">
          <div className="mb-6 lg:hidden">
            <BrandLogo size="sm" />
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#111315]">
              Sign in to ilectronic
            </h1>
            <p className="text-sm text-[#6B7280]">
              Enter your email and password to sync your workspace.
            </p>
          </div>

          <div className="mt-6">
            <AuthForm
              mode="login"
              notice={notice}
              onModeChange={() => navigate('/signup', { state })}
              onSuccess={() => navigate(redirectTo, { replace: true })}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

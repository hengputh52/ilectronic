import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { useAuth } from '../../context/authContextDef'
import { BrandLogo } from '../ui/BrandLogo'
import { AuthForm } from './AuthForm'

export function AuthModal() {
  const { authModalMode, authModalReason, openAuthModal, closeAuthModal } =
    useAuth()

  useEffect(() => {
    if (!authModalMode) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [authModalMode, closeAuthModal])

  if (!authModalMode) return null

  const isSignup = authModalMode === 'signup'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isSignup ? 'Sign up' : 'Sign in'}
    >
      <div
        className="fixed inset-0 bg-black/30 backdrop-blur-xs"
        onClick={closeAuthModal}
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <BrandLogo size="sm" />
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close authentication modal"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111315]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="mt-5 grid grid-cols-2 rounded-full border border-[#E5E7EB] bg-[#F7F7F8] p-1">
          <button
            type="button"
            onClick={() => openAuthModal('login', authModalReason ?? undefined)}
            className={`cursor-pointer rounded-full py-2 text-xs font-medium transition-colors ${
              !isSignup
                ? 'bg-white text-[#111315] shadow-xs'
                : 'text-[#6B7280] hover:text-[#111315]'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('signup', authModalReason ?? undefined)}
            className={`cursor-pointer rounded-full py-2 text-xs font-medium transition-colors ${
              isSignup
                ? 'bg-white text-[#111315] shadow-xs'
                : 'text-[#6B7280] hover:text-[#111315]'
            }`}
          >
            Sign up
          </button>
        </div>

        <div className="mt-5">
          <h2 className="font-display text-xl font-semibold tracking-tight text-[#111315]">
            {isSignup ? 'Create your account' : 'Welcome back'}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
            {authModalReason ||
              (isSignup
                ? 'Save AI Assistant conversations and quickly resume your recent searches.'
                : 'Sign in to access saved conversations and synced search history.')}
          </p>
        </div>

        <div className="mt-5">
          <AuthForm
            key={authModalMode}
            mode={authModalMode}
            onModeChange={(next) =>
              openAuthModal(next, authModalReason ?? undefined)
            }
            onSuccess={closeAuthModal}
            compact
          />
        </div>

        <div className="mt-4 border-t border-[#F3F4F6] pt-3 text-center">
          <Link
            to={isSignup ? '/signup' : '/login'}
            onClick={closeAuthModal}
            className="text-[11px] font-medium text-[#6B7280] transition-colors hover:text-[#111315]"
          >
            Open full {isSignup ? 'sign up' : 'sign in'} page
          </Link>
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react'
import { useAuth, type AuthModalMode } from '../../context/authContextDef'
import { Button } from '../ui/Button'

interface AuthFormProps {
  mode: AuthModalMode
  onModeChange?: (nextMode: AuthModalMode) => void
  onSuccess?: () => void
  notice?: string | null
  compact?: boolean
}

export function AuthForm({
  mode,
  onModeChange,
  onSuccess,
  notice,
  compact = false,
}: AuthFormProps) {
  const { login, signup } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isSignup = mode === 'signup'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError('Please enter your email address.')
      return
    }
    if (isSignup && password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (!password) {
      setError('Please enter your password.')
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      if (isSignup) {
        await signup({
          email: trimmedEmail,
          password,
          display_name: displayName.trim() || undefined,
        })
      } else {
        await login({
          email: trimmedEmail,
          password,
        })
      }
      onSuccess?.()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isSignup
            ? 'Unable to create your account.'
            : 'Invalid email or password.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className={compact ? 'space-y-4' : 'space-y-5'} noValidate>
      {notice && !error && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs leading-relaxed text-[#92400E]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]" strokeWidth={1.75} />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[#FED7AA] bg-[#FFF7ED] px-3.5 py-2.5 text-xs leading-relaxed text-[#9A3412]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#EA580C]" strokeWidth={1.75} />
          <span>{error}</span>
        </div>
      )}

      {isSignup && (
        <div className="space-y-1.5">
          <label
            htmlFor="auth-display-name"
            className="block text-xs font-medium text-[#374151]"
          >
            Display name <span className="text-[#9CA3AF]">(optional)</span>
          </label>
          <div className="relative flex items-center">
            <User
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#9CA3AF]"
              strokeWidth={1.75}
            />
            <input
              id="auth-display-name"
              type="text"
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Alex Chen"
              maxLength={100}
              className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] pr-3.5 pl-10 text-sm text-[#111315] placeholder:text-[#9CA3AF] transition-colors focus:border-[#111315]/40 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="auth-email"
          className="block text-xs font-medium text-[#374151]"
        >
          Email address
        </label>
        <div className="relative flex items-center">
          <Mail
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#9CA3AF]"
            strokeWidth={1.75}
          />
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] pr-3.5 pl-10 text-sm text-[#111315] placeholder:text-[#9CA3AF] transition-colors focus:border-[#111315]/40 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="auth-password"
            className="block text-xs font-medium text-[#374151]"
          >
            Password
          </label>
          {isSignup && (
            <span className="font-mono text-[11px] text-[#9CA3AF]">
              Min. 8 chars
            </span>
          )}
        </div>
        <div className="relative flex items-center">
          <Lock
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#9CA3AF]"
            strokeWidth={1.75}
          />
          <input
            id="auth-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'}
            minLength={isSignup ? 8 : 1}
            className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] pr-10 pl-10 text-sm text-[#111315] placeholder:text-[#9CA3AF] transition-colors focus:border-[#111315]/40 focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-2.5 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#9CA3AF] transition-colors hover:bg-[#F3F4F6] hover:text-[#111315]"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Eye className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={submitting}
        className="w-full justify-center"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{isSignup ? 'Creating account...' : 'Signing in...'}</span>
          </>
        ) : (
          <>
            <span>{isSignup ? 'Create account' : 'Sign in'}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </>
        )}
      </Button>

      {onModeChange && (
        <p className="pt-1 text-center text-xs text-[#6B7280]">
          {isSignup ? 'Already have an account?' : "Don't have an account yet?"}{' '}
          <button
            type="button"
            onClick={() => {
              setError(null)
              onModeChange(isSignup ? 'login' : 'signup')
            }}
            className="cursor-pointer font-semibold text-[#111315] underline-offset-4 hover:underline"
          >
            {isSignup ? 'Sign in' : 'Sign up'}
          </button>
        </p>
      )}
    </form>
  )
}

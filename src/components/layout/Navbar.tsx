import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  UserCheck,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/authContextDef'
import { useChat } from '../../context/chatContextDef'
import { useHealth } from '../../context/healthContextDef'
import { getUserInitials } from '../../lib/format'
import { Badge } from '../ui/Badge'
import { BrandLogo } from '../ui/BrandLogo'
import { Button } from '../ui/Button'

const NAV_LINKS = [
  { to: '/', label: 'Discover', end: true },
  { to: '/products', label: 'Catalog', end: false },
  { to: '/chat', label: 'AI Assistant', end: false },
  { to: '/status', label: 'Status', end: false },
]

export function Navbar() {
  const { health, isOnline, isChecking } = useHealth()
  const { openDrawer, messages } = useChat()
  const { user, isAuthenticated, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [quickQuery, setQuickQuery] = useState('')
  const userMenuRef = useRef<HTMLDivElement | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!userMenuOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false)
      }
    }
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setUserMenuOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [userMenuOpen])

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = quickQuery.trim()
    if (!trimmed) return
    setMobileOpen(false)
    navigate(`/?q=${encodeURIComponent(trimmed)}`)
    setQuickQuery('')
  }

  const handleLogout = async (allSessions = false) => {
    setUserMenuOpen(false)
    setMobileOpen(false)
    await logout({ allSessions })
  }

  const displayLabel =
    user?.display_name?.trim() || user?.email?.split('@')[0] || 'Account'
  const initials = getUserInitials(user?.display_name, user?.email)

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E7EB]/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Wordmark */}
        <Link
          to="/"
          className="inline-flex shrink-0 items-center focus-visible:outline-none"
          aria-label="ilectronic home"
        >
          <BrandLogo size="md" />
        </Link>

        {/* Center Navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'bg-[#F3F4F6] text-[#111315]'
                    : 'text-[#6B7280] hover:text-[#111315]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Utilities */}
        <div className="flex items-center gap-2">
          <form onSubmit={handleQuickSubmit} className="hidden xl:block">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#9CA3AF]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search devices..."
                aria-label="Quick search"
                className="h-9 w-40 rounded-full border border-[#E5E7EB] bg-[#F7F7F8] pr-3 pl-8.5 text-xs text-[#111315] placeholder:text-[#9CA3AF] transition-all duration-150 focus:w-52 focus:border-[#111315]/30 focus:bg-white focus:outline-none"
              />
            </div>
          </form>

          {/* Subtle Live Dot */}
          <Link
            to="/status"
            title={
              isOnline
                ? `Backend online (${health?.catalog_size?.toLocaleString() ?? '--'} products)`
                : 'Backend offline'
            }
            className="hidden items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#4B5563] transition-colors hover:border-[#D1D5DB] lg:inline-flex"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isChecking
                  ? 'bg-[#D97706]'
                  : isOnline
                    ? 'bg-[#10B981]'
                    : 'bg-[#EA580C]'
              }`}
            />
            <span className="font-mono text-[11px]">
              {isChecking ? 'Sync' : isOnline ? 'Online' : 'Offline'}
            </span>
          </Link>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => openDrawer()}
            aria-label="Open AI Assistant"
          >
            <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">AI Assistant</span>
            {messages.length > 0 && (
              <span className="ml-0.5 rounded-full bg-[#111315] px-1.5 text-[10px] text-white">
                {messages.length}
              </span>
            )}
          </Button>

          {/* Auth User Menu (Desktop) */}
          {isAuthenticated && user ? (
            <div ref={userMenuRef} className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-[#E5E7EB] bg-white pr-2.5 pl-1.5 text-xs font-medium text-[#111315] transition-colors hover:border-[#9CA3AF] hover:bg-[#FAFAFB]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#111315] font-mono text-[10px] font-semibold text-white">
                  {initials}
                </span>
                <span className="max-w-[110px] truncate">{displayLabel}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#6B7280] transition-transform ${
                    userMenuOpen ? 'rotate-180' : ''
                  }`}
                  strokeWidth={1.75}
                />
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-1.5 shadow-[0_16px_40px_rgba(17,19,21,0.12)]"
                >
                  <div className="border-b border-[#F3F4F6] px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-[#111315]">
                        {displayLabel}
                      </p>
                      <Badge variant={user.role === 'admin' ? 'amber' : 'neutral'}>
                        <span className="font-mono text-[10px] uppercase">
                          {user.role}
                        </span>
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#6B7280]">
                      {user.email}
                    </p>
                  </div>

                  <div className="py-1">
                    <Link
                      to="/chat"
                      role="menuitem"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#374151] transition-colors hover:bg-[#F7F7F8] hover:text-[#111315]"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-[#6B7280]" strokeWidth={1.75} />
                      Saved conversations
                    </Link>
                  </div>

                  <div className="border-t border-[#F3F4F6] pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleLogout(false)}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#374151] transition-colors hover:bg-[#FFF7ED] hover:text-[#C2410C]"
                    >
                      <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-1.5 md:flex">
              <Link
                to="/login"
                className="inline-flex h-9 items-center justify-center rounded-full px-3 text-xs font-medium text-[#4B5563] transition-colors hover:bg-[#F3F4F6] hover:text-[#111315]"
              >
                Sign in
              </Link>
              <Link to="/signup">
                <Button variant="primary" size="sm">
                  Sign up
                </Button>
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] text-[#111315] md:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-[#E5E7EB] bg-white px-4 py-4 md:hidden">
          <form onSubmit={handleQuickSubmit} className="mb-3">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#9CA3AF]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search products or ask a question..."
                className="h-10 w-full rounded-full border border-[#E5E7EB] bg-[#F7F7F8] pr-4 pl-10 text-sm text-[#111315] placeholder:text-[#9CA3AF] focus:border-[#111315]/30 focus:bg-white focus:outline-none"
              />
            </div>
          </form>

          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'bg-[#F3F4F6] text-[#111315]'
                      : 'text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111315]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          {/* Mobile Auth Section */}
          <div className="mt-4 border-t border-[#E5E7EB] pt-4">
            {isAuthenticated && user ? (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FAFAFB] px-3.5 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111315] font-mono text-xs font-semibold text-white">
                    {initials}
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-[#111315]">
                      <span className="truncate">{displayLabel}</span>
                      <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                    </p>
                    <p className="truncate text-xs text-[#6B7280]">{user.email}</p>
                  </div>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleLogout(false)}
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Sign out
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-sm font-medium text-[#111315] transition-colors hover:bg-[#F9FAFB]"
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-full bg-[#111315] text-sm font-medium text-white transition-colors hover:bg-[#26292E]"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

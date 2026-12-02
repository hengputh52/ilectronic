import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, MessageSquare, Search, X } from 'lucide-react'
import { useChat } from '../../context/chatContextDef'
import { useHealth } from '../../context/healthContextDef'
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
  const [mobileOpen, setMobileOpen] = useState(false)
  const [quickQuery, setQuickQuery] = useState('')
  const navigate = useNavigate()

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = quickQuery.trim()
    if (!trimmed) return
    setMobileOpen(false)
    navigate(`/?q=${encodeURIComponent(trimmed)}`)
    setQuickQuery('')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E7EB]/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Wordmark */}
        <Link
          to="/"
          className="inline-flex items-center focus-visible:outline-none"
          aria-label="CatalogSearch home"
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
        <div className="flex items-center gap-2.5">
          <form onSubmit={handleQuickSubmit} className="hidden lg:block">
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
                className="h-9 w-44 rounded-full border border-[#E5E7EB] bg-[#F7F7F8] pr-3 pl-8.5 text-xs text-[#111315] placeholder:text-[#9CA3AF] transition-all duration-150 focus:w-56 focus:border-[#111315]/30 focus:bg-white focus:outline-none"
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
            className="hidden items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#4B5563] transition-colors hover:border-[#D1D5DB] sm:inline-flex"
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
            variant="primary"
            size="sm"
            onClick={() => openDrawer()}
            aria-label="Open AI Assistant"
          >
            <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">AI Assistant</span>
            {messages.length > 0 && (
              <span className="ml-0.5 rounded-full bg-white/20 px-1.5 text-[10px]">
                {messages.length}
              </span>
            )}
          </Button>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] text-[#111315] md:hidden"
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
        </div>
      )}
    </header>
  )
}

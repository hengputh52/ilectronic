import { Link } from 'react-router-dom'
import { API_BASE_URL } from '../../lib/api'
import { BrandLogo } from '../ui/BrandLogo'

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#E5E7EB] bg-[#FAFAFB]">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-1.5">
          <Link to="/" className="inline-flex items-center">
            <BrandLogo size="sm" />
          </Link>
          <p className="text-xs text-[#6B7280]">
            ML-powered electronics discovery &amp; grounded AI Assistant ·{' '}
            <span className="font-mono text-[11px] text-[#4B5563]">
              {API_BASE_URL}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#6B7280]">
          <Link to="/" className="transition-colors hover:text-[#111315]">
            Discover
          </Link>
          <Link to="/products" className="transition-colors hover:text-[#111315]">
            Catalog
          </Link>
          <Link to="/chat" className="transition-colors hover:text-[#111315]">
            AI Assistant
          </Link>
          <Link to="/status" className="transition-colors hover:text-[#111315]">
            System Status
          </Link>
        </div>
      </div>
    </footer>
  )
}

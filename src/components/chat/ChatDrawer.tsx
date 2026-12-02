import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Maximize2, X } from 'lucide-react'
import { useChat } from '../../context/chatContextDef'
import { ChatWindow } from './ChatWindow'

export function ChatDrawer() {
  const { isDrawerOpen, closeDrawer } = useChat()

  useEffect(() => {
    if (!isDrawerOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isDrawerOpen, closeDrawer])

  if (!isDrawerOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="AI Assistant"
    >
      <div
        className="fixed inset-0 bg-black/25 backdrop-blur-xs"
        onClick={closeDrawer}
      />

      <aside className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[#E5E7EB] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#111315]">
              AI Assistant
            </h2>
            <p className="text-xs text-[#6B7280]">
              Catalog-grounded answers and device comparisons
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/chat"
              onClick={closeDrawer}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#4B5563] transition-colors hover:border-[#9CA3AF] hover:text-[#111315]"
            >
              <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Full view
            </Link>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close drawer"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111315]"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden p-4">
          <ChatWindow variant="drawer" onSelectProduct={closeDrawer} className="h-full" />
        </div>
      </aside>
    </div>
  )
}

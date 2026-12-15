import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { History, Maximize2, PanelLeftClose, X } from 'lucide-react'
import { useChat } from '../../context/chatContextDef'
import { ChatWindow } from './ChatWindow'
import { ConversationSidebar } from './ConversationSidebar'

export function ChatDrawer() {
  const { isDrawerOpen, closeDrawer, conversations } = useChat()
  const [historyOpen, setHistoryOpen] = useState(true)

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

      <aside
        className={`relative z-10 flex h-full w-full flex-col border-l border-[#E5E7EB] bg-white shadow-2xl transition-all duration-200 ${
          historyOpen ? 'max-w-3xl' : 'max-w-xl'
        }`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setHistoryOpen((prev) => !prev)}
              aria-label={historyOpen ? 'Hide conversation history' : 'Show conversation history'}
              title={historyOpen ? 'Hide history' : 'Show history'}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors ${
                historyOpen
                  ? 'border-[#111315] bg-[#111315] text-white'
                  : 'border-[#E5E7EB] bg-white text-[#4B5563] hover:border-[#9CA3AF] hover:text-[#111315]'
              }`}
            >
              {historyOpen ? (
                <PanelLeftClose className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <History className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              <span className="hidden sm:inline">History</span>
              {conversations.length > 0 && (
                <span
                  className={`rounded-full px-1.5 font-mono text-[10px] ${
                    historyOpen
                      ? 'bg-white/20 text-white'
                      : 'bg-[#F3F4F6] text-[#4B5563]'
                  }`}
                >
                  {conversations.length}
                </span>
              )}
            </button>

            <div className="min-w-0">
              <h2 className="truncate font-display text-base font-semibold text-[#111315]">
                AI Assistant
              </h2>
              <p className="hidden truncate text-xs text-[#6B7280] sm:block">
                Catalog-grounded answers and device comparisons
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/chat"
              onClick={closeDrawer}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#4B5563] transition-colors hover:border-[#9CA3AF] hover:text-[#111315]"
            >
              <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Full view</span>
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

        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {/* Desktop Left Conversation History Rail */}
          {historyOpen && (
            <div className="hidden h-full w-60 shrink-0 border-r border-[#E5E7EB] md:block">
              <ConversationSidebar variant="drawer" />
            </div>
          )}

          {/* Mobile Overlay Conversation Rail */}
          {historyOpen && (
            <div className="absolute inset-0 z-20 flex md:hidden">
              <div className="h-full w-64 max-w-[82%] border-r border-[#E5E7EB] bg-[#FAFAFB] shadow-xl">
                <ConversationSidebar
                  variant="drawer"
                  onSelectComplete={() => setHistoryOpen(false)}
                />
              </div>
              <button
                type="button"
                aria-label="Close history overlay"
                onClick={() => setHistoryOpen(false)}
                className="flex-1 bg-black/20"
              />
            </div>
          )}

          <div className="min-w-0 flex-1 overflow-hidden p-3 sm:p-4">
            <ChatWindow
              variant="drawer"
              onSelectProduct={closeDrawer}
              className="h-full"
            />
          </div>
        </div>
      </aside>
    </div>
  )
}

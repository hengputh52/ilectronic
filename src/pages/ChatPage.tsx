import { useState } from 'react'
import {
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  X,
} from 'lucide-react'
import { ChatWindow } from '../components/chat/ChatWindow'
import { ConversationSidebar } from '../components/chat/ConversationSidebar'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { useChat } from '../context/chatContextDef'
import { useHealth } from '../context/healthContextDef'

export function ChatPage() {
  const {
    messages,
    activeConversationTitle,
    conversations,
    startNewConversation,
  } = useChat()
  const { isOnline } = useHealth()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileRailOpen, setMobileRailOpen] = useState(false)

  const firstUserMsg = messages.find((m) => m.role === 'user')?.content
  const headerTitle = activeConversationTitle || firstUserMsg || 'AI Assistant'

  return (
    <div className="relative flex h-full w-full overflow-hidden bg-white">
      {/* Desktop Collapsible Left Conversation History Rail */}
      {sidebarOpen && (
        <aside className="hidden h-full w-72 shrink-0 border-r border-[#E5E7EB] lg:block">
          <ConversationSidebar
            variant="page"
            showQuickTopics
            showTelemetryFooter
          />
        </aside>
      )}

      {/* Mobile Slide-Over Conversation History Rail */}
      {mobileRailOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Conversation history"
        >
          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[#E5E7EB] bg-[#FAFAFB] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-white px-4 py-3">
              <span className="font-display text-sm font-semibold text-[#111315]">
                Conversations
              </span>
              <button
                type="button"
                onClick={() => setMobileRailOpen(false)}
                aria-label="Close sidebar"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111315]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              <ConversationSidebar
                variant="page"
                showQuickTopics
                showTelemetryFooter
                onSelectComplete={() => setMobileRailOpen(false)}
              />
            </div>
          </div>
          <div
            className="flex-1 bg-black/25 backdrop-blur-xs"
            onClick={() => setMobileRailOpen(false)}
          />
        </div>
      )}

      {/* Full-Screen Main Chat Canvas */}
      <section className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white">
        {/* Minimal Workspace Sub-Header */}
        <div className="flex h-13 shrink-0 items-center justify-between gap-3 border-b border-[#E5E7EB]/80 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            {/* Desktop Toggle */}
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
              className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111315] lg:inline-flex"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>

            {/* Mobile Toggle */}
            <button
              type="button"
              onClick={() => setMobileRailOpen(true)}
              aria-label="Open conversations sidebar"
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-2.5 text-xs font-medium text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111315] lg:hidden"
            >
              <PanelLeftOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>History</span>
              {conversations.length > 0 && (
                <span className="rounded-full bg-[#F3F4F6] px-1.5 font-mono text-[10px]">
                  {conversations.length}
                </span>
              )}
            </button>

            <h1 className="truncate font-display text-sm font-semibold text-[#111315]">
              {headerTitle}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Badge
              variant={isOnline ? 'emerald' : 'warning'}
              dot
              className="lg:hidden"
            >
              {isOnline ? 'Online' : 'Offline'}
            </Badge>

            {messages.length > 0 && (
              <Button variant="ghost" size="sm" onClick={startNewConversation}>
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span className="hidden sm:inline">New Conversation</span>
              </Button>
            )}
          </div>
        </div>

        {/* Full-Height Chat Window */}
        <div className="min-h-0 flex-1 overflow-hidden">
          <ChatWindow variant="fullscreen" />
        </div>
      </section>
    </div>
  )
}

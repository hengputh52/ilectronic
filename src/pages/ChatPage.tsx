import { useState } from 'react'
import {
  CheckCircle2,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { ChatWindow } from '../components/chat/ChatWindow'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { useChat } from '../context/chatContextDef'
import { useHealth } from '../context/healthContextDef'

const QUICK_TOPICS = [
  {
    group: 'Compare & Decide',
    prompts: [
      'Compare Sony WH-1000XM5 vs Bose QuietComfort',
      'Best noise cancelling headphones under $350',
    ],
  },
  {
    group: 'Work & Power',
    prompts: [
      'Best laptop under $1000 for coding?',
      'Can a 65W GaN charger power a MacBook?',
      'Best USB-C power bank for travel',
    ],
  },
]

export function ChatPage() {
  const { messages, sendMessage, clearSession } = useChat()
  const { isOnline, health } = useHealth()
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const assistantCount = messages.filter((m) => m.role === 'assistant').length
  const groundedCount = messages.filter(
    (m) => m.role === 'assistant' && m.grounded
  ).length

  const firstUserMsg = messages.find((m) => m.role === 'user')?.content

  return (
    <div className="flex h-full w-full overflow-hidden bg-white">
      {/* Collapsible Minimal Dribbble Left Rail */}
      {sidebarOpen && (
        <aside className="hidden h-full w-72 shrink-0 flex-col justify-between border-r border-[#E5E7EB] bg-[#FAFAFB] p-4 lg:flex">
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto">
            <Button
              variant="primary"
              size="md"
              onClick={clearSession}
              className="w-full justify-center"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
              New chat
            </Button>

            {/* Quick Prompt Library */}
            <div className="space-y-5">
              {QUICK_TOPICS.map((section) => (
                <div key={section.group} className="space-y-1.5">
                  <p className="px-2 text-[11px] font-semibold tracking-wide text-[#9CA3AF] uppercase">
                    {section.group}
                  </p>
                  <div className="space-y-1">
                    {section.prompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="flex w-full cursor-pointer items-start gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[#4B5563] transition-colors hover:bg-white hover:text-[#111315] hover:shadow-2xs"
                      >
                        <Sparkles
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9CA3AF]"
                          strokeWidth={1.6}
                        />
                        <span className="line-clamp-2 leading-snug">{prompt}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Compact Grounding Telemetry */}
          <div className="mt-4 space-y-2.5 rounded-2xl border border-[#E5E7EB] bg-white p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[#111315]">RAG Engine</span>
              <Badge variant={isOnline ? 'emerald' : 'warning'} dot>
                {isOnline ? 'Online' : 'Offline'}
              </Badge>
            </div>
            <div className="flex items-center justify-between text-[#6B7280]">
              <span>Catalog indexed</span>
              <span className="font-mono font-medium text-[#111315]">
                {health?.catalog_size?.toLocaleString() ?? '--'}
              </span>
            </div>
            {assistantCount > 0 && (
              <div className="flex items-center justify-between text-[#6B7280]">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                  Grounded
                </span>
                <span className="font-mono font-medium text-[#047857]">
                  {groundedCount}/{assistantCount}
                </span>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Full-Screen Main Chat Canvas */}
      <section className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white">
        {/* Minimal Workspace Sub-Header */}
        <div className="flex h-13 shrink-0 items-center justify-between gap-3 border-b border-[#E5E7EB]/80 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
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

            <h1 className="truncate font-display text-sm font-semibold text-[#111315]">
              {firstUserMsg || 'AI Assistant'}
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
              <Button variant="ghost" size="sm" onClick={clearSession}>
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">New chat</span>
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

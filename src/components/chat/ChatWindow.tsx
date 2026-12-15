import { useEffect, useRef } from 'react'
import {
  ArrowUp,
  BatteryCharging,
  Headphones,
  Laptop,
  Plus,
  Scale,
  Sparkles,
  Square,
} from 'lucide-react'
import { useChat } from '../../context/chatContextDef'
import { BrandLogo } from '../ui/BrandLogo'
import { Button } from '../ui/Button'
import { OfflineBanner } from '../ui/OfflineBanner'
import { MessageBubble } from './MessageBubble'

const STARTER_PROMPTS = [
  {
    icon: Laptop,
    tag: 'Laptops',
    text: 'Best laptop under $1000 for coding?',
  },
  {
    icon: BatteryCharging,
    tag: 'Compatibility',
    text: 'Can a 65W GaN charger power a MacBook?',
  },
  {
    icon: Headphones,
    tag: 'Compare',
    text: 'Compare Sony WH-1000XM5 vs Bose QuietComfort',
  },
  {
    icon: Scale,
    tag: 'Power',
    text: 'Which power bank supports fast USB-C PD charging?',
  },
]

interface ChatWindowProps {
  variant?: 'fullscreen' | 'drawer'
  onSelectProduct?: () => void
  className?: string
}

export function ChatWindow({
  variant = 'fullscreen',
  onSelectProduct,
  className = '',
}: ChatWindowProps) {
  const {
    messages,
    isSending,
    isLoadingConversation,
    error,
    draftInput,
    activeConversationTitle,
    setDraftInput,
    sendMessage,
    stopStreaming,
    startNewConversation,
  } = useChat()

  const isDrawer = variant === 'drawer'
  const scrollEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: isSending ? 'auto' : 'smooth' })
  }, [messages, isSending, isLoadingConversation])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!draftInput.trim() || isSending) return
    sendMessage(draftInput)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (draftInput.trim() && !isSending) {
        sendMessage(draftInput)
      }
    }
  }

  const hasStreamingBubble = messages.some((m) => m.isStreaming)

  return (
    <div
      className={`flex h-full flex-col overflow-hidden bg-white ${
        isDrawer ? 'rounded-2xl border border-[#E5E7EB]' : ''
      } ${className}`}
    >
      {/* Compact Header Only Inside Drawer */}
      {isDrawer && (
        <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#111315]" strokeWidth={1.75} />
            <span className="truncate text-xs font-semibold text-[#111315]">
              {activeConversationTitle || 'New conversation'}
            </span>
          </div>

          {messages.length > 0 && (
            <Button variant="ghost" size="sm" onClick={startNewConversation} className="h-7 px-2.5 text-[11px]">
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              New chat
            </Button>
          )}
        </div>
      )}

      {/* Scrollable Conversation Stage */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div
          className={`mx-auto w-full ${
            isDrawer
              ? 'px-4 py-5'
              : 'max-w-5xl px-4 py-8 sm:px-8 sm:py-10'
          }`}
        >
          {isLoadingConversation ? (
            <div className="space-y-6 py-4">
              <div className="flex justify-end">
                <div className="skeleton-shimmer h-11 w-2/3 max-w-sm rounded-3xl" />
              </div>
              <div className="space-y-3">
                <div className="skeleton-shimmer h-5 w-32 rounded-full" />
                <div className="skeleton-shimmer h-20 w-full max-w-2xl rounded-2xl" />
                <div className="skeleton-shimmer h-28 w-full max-w-2xl rounded-2xl" />
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div
              className={`mx-auto flex flex-col items-center justify-center text-center ${
                isDrawer ? 'max-w-md py-6' : 'max-w-2xl py-10 sm:py-16'
              }`}
            >
              <BrandLogo
                size={isDrawer ? 'md' : 'lg'}
                showWordmark={false}
                className="mb-5"
              />

              <h2
                className={`font-display font-semibold tracking-tight text-[#111315] ${
                  isDrawer ? 'text-xl' : 'text-3xl sm:text-4xl'
                }`}
              >
                What electronics are you looking for?
              </h2>
              <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-[#6B7280] sm:text-[15px]">
                Ask for side-by-side comparisons, compatibility checks, or tailored picks grounded directly in the hardware catalog.
              </p>

              {/* Minimalist Prompt Cards */}
              <div
                className={`mt-8 grid w-full gap-3 text-left ${
                  isDrawer ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
                }`}
              >
                {STARTER_PROMPTS.map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.text}
                      type="button"
                      onClick={() => sendMessage(item.text)}
                      className="group flex cursor-pointer items-start gap-3.5 rounded-2xl border border-[#E5E7EB] bg-[#FAFAFB] p-4 text-left transition-all duration-150 hover:border-[#9CA3AF] hover:bg-white hover:shadow-xs"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#111315] shadow-xs transition-colors group-hover:bg-[#111315] group-hover:text-white">
                        <Icon className="h-4 w-4" strokeWidth={1.65} />
                      </span>
                      <span className="space-y-0.5">
                        <span className="block text-[11px] font-medium text-[#6B7280]">
                          {item.tag}
                        </span>
                        <span className="block text-sm font-medium text-[#111315]">
                          {item.text}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-9 pb-4">
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  compact={isDrawer}
                  onSelectProduct={onSelectProduct}
                />
              ))}
            </div>
          )}

          {isSending && !hasStreamingBubble && (
            <div className="mt-6 flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F3F4F6] text-[#111315]">
                <Sparkles className="h-3.5 w-3.5 animate-pulse" strokeWidth={1.75} />
              </span>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#FAFAFB] px-4 py-2 text-xs font-medium text-[#4B5563]">
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#111315]" />
                Searching catalog &amp; ranking products...
              </div>
            </div>
          )}

          {error && (
            <div className="mt-6">
              <OfflineBanner
                message={error}
                onRetry={() => {
                  const lastUser = [...messages]
                    .reverse()
                    .find((m) => m.role === 'user')
                  if (lastUser) sendMessage(lastUser.content)
                }}
              />
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>
      </div>

      {/* Floating Minimalist Input Dock */}
      <div
        className={`shrink-0 bg-gradient-to-t from-white via-white to-white/80 ${
          isDrawer
            ? 'border-t border-[#E5E7EB] p-3'
            : 'px-4 pt-3 pb-5 sm:px-8 sm:pb-6'
        }`}
      >
        <form
          onSubmit={handleSubmit}
          className={`mx-auto w-full ${isDrawer ? '' : 'max-w-3xl'}`}
        >
          <div className="flex items-end gap-2 rounded-3xl border border-[#E5E7EB] bg-white p-2 pl-4 shadow-[0_8px_30px_rgba(17,19,21,0.06)] transition-all duration-150 focus-within:border-[#111315]/35 focus-within:shadow-[0_10px_36px_rgba(17,19,21,0.09)]">
            <textarea
              rows={isDrawer ? 2 : 1}
              value={draftInput}
              onChange={(e) => setDraftInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoadingConversation}
              placeholder="Ask anything about electronics, specs, or comparisons..."
              className="max-h-36 min-h-[40px] flex-1 resize-none bg-transparent py-2 text-sm text-[#111315] placeholder:text-[#9CA3AF] focus:outline-none disabled:opacity-50 sm:text-[15px]"
            />
            {isSending ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={stopStreaming}
                aria-label="Stop generating"
                title="Stop generating"
                className="h-10 w-10 shrink-0 p-0"
              >
                <Square className="h-3.5 w-3.5 fill-current" strokeWidth={2} />
              </Button>
            ) : (
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={!draftInput.trim() || isLoadingConversation}
                aria-label="Send message"
                className="h-10 w-10 shrink-0 p-0"
              >
                <ArrowUp className="h-4 w-4" strokeWidth={2} />
              </Button>
            )}
          </div>

          {!isDrawer && (
            <p className="mt-2.5 text-center text-[11px] text-[#9CA3AF]">
              AI Assistant responses stream live &amp; cite verified ilectronic specs · Press Enter to send
            </p>
          )}
        </form>
      </div>
    </div>
  )
}

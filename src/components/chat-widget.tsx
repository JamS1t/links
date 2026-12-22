import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, ArrowUp, X } from 'lucide-react'
import { Pair } from './pair'
import { OPEN_EVENT, postChat, SITE, splitLinks, splitSSE, warmChat, type StreamEvent } from '@/lib/chat'

// Same assistant as the sitsit.dev chat widget, restyled only where this page differs.

type Message = { role: 'user' | 'assistant'; content: string }
type Notice = { text: string; form: boolean } | null

const GREETING =
  "Hi, I'm James's assistant. Ask me about his work, or send him your project."
const STARTERS = ['What do you build?', 'Are you available?']
// The guided enquiry (three taps, a sentence, name and email) lives on sitsit.dev, which owns the form and its delivery.
const ENQUIRY = `${SITE}/?chat=1&from=links`
const OFFLINE = 'The assistant is offline right now. Please use the contact form.'
const LOST = 'Connection lost. Try again.'
// Distinct from OFFLINE (the server's own 503), so the two failures can be told apart.
const UNREACHABLE = "Couldn't reach the assistant. Check your connection and try again, or use the contact form."
const MINI_KEY = 'chat:minimized'
// Each visit opens with the full launcher; past this many pixels of scroll it shrinks to its icon and stays
// that way for the rest of the visit (sessionStorage, so reloads keep it and a new tab or visit starts full).
const SCROLL_MINI = 80
const SCROLLED_KEY = 'chat:scrolled'
/** Assistant text as plain text nodes; only allow-listed links become anchors, opened in a new tab. */
function Rendered({ text }: { text: string }) {
  return (
    <>
      {splitLinks(text).map((part, i) =>
        typeof part === 'string' ? (
          part
        ) : (
          <a key={i} href={part.href} className="underline underline-offset-2 hover:text-accent" target="_blank" rel="noopener noreferrer">
            {part.label}
          </a>
        ),
      )}
    </>
  )
}

export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [notice, setNotice] = useState<Notice>(null)
  const [leadSent, setLeadSent] = useState(false)
  const [announce, setAnnounce] = useState('')
  const [sheet, setSheet] = useState(() => window.matchMedia('(max-width: 639px)').matches)
  const [mini, setMini] = useState(() => {
    try {
      return localStorage.getItem(MINI_KEY) === '1'
    } catch {
      return false
    }
  })
  const [scrolled, setScrolled] = useState(() => {
    try {
      if (sessionStorage.getItem(SCROLLED_KEY) === '1') return true
    } catch {}
    return false
  })
  const rootRef = useRef<HTMLDivElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const launcherRef = useRef<HTMLButtonElement>(null)
  const minimizeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const stopRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const closeTimer = useRef(0)

  useEffect(() => {
    const onOpen = () => openPanel()
    window.addEventListener(OPEN_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_EVENT, onOpen)
  }, [])

  useEffect(() => {
    if (scrolled) return
    const onScroll = () => {
      if (window.scrollY <= SCROLL_MINI) return
      // The minimize button hides when the launcher shrinks, so keep keyboard focus on the launcher.
      if (document.activeElement === minimizeRef.current) launcherRef.current?.focus({ preventScroll: true })
      setScrolled(true)
      try {
        sessionStorage.setItem(SCROLLED_KEY, '1')
      } catch {}
      window.removeEventListener('scroll', onScroll)
    }
    onScroll() // a reload that restores the scroll position
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  },[scrolled])

  // Below 640px the panel is a full-screen sheet, so it is modal: the page behind goes inert.
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const update = () => setSheet(mq.matches)
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  // Layout effect: the page must be usable again before focus goes back to the button that opened the chat.
  useLayoutEffect(() => {
    if (!open || !sheet) return
    const siblings = [...document.body.children].filter((el) => el !== rootRef.current && !el.hasAttribute('inert'))
    siblings.forEach((el) => el.setAttribute('inert', ''))
    return () => siblings.forEach((el) => el.removeAttribute('inert'))
  }, [open, sheet])

  // The input is disabled while a reply streams, so focus moves to Stop; Esc keeps working.
  useEffect(() => {
    if (!open) return
    // On touch the keyboard waits for a tap; the panel takes focus instead.
    const touch = matchMedia('(pointer: coarse)').matches
    ;(streaming ? stopRef : touch ? panelRef : inputRef).current?.focus({ preventScroll: true })
  }, [streaming, open])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [messages, notice])

  function setMinimized(v: boolean) {
    setMini(v)
    try {
      localStorage.setItem(MINI_KEY, v ? '1' : '0')
    } catch {}
    requestAnimationFrame(() => launcherRef.current?.focus())
  }

  function openPanel() {
    clearTimeout(closeTimer.current)
    setClosing(false)
    if (panelRef.current) return inputRef.current?.focus() // already open
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setOpen(true)
    warmChat()
  }

  function close() {
    // Closing ends the reply, so a hidden panel never keeps spending tokens.
    abortRef.current?.abort()
    if (closing) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return finishClose()
    setClosing(true)
    closeTimer.current = window.setTimeout(finishClose, 220)
  }

  function finishClose() {
    setOpen(false)
    setClosing(false)
    const opener = openerRef.current
    requestAnimationFrame(() =>
      (opener?.isConnected && opener !== document.body ? opener : launcherRef.current)?.focus({ preventScroll: true }),
    )
  }

  function appendToLast(v: string) {
    setMessages((m) => {
      const copy = m.slice()
      const last = copy[copy.length - 1]
      copy[copy.length - 1] = { ...last, content: last.content + v }
      return copy
    })
  }

  function replaceLast(v: string) {
    setMessages((m) => [...m.slice(0, -1), { role: 'assistant', content: v }])
  }

  async function send(text: string) {
    const content = text.trim()
    if (!content || streaming) return
    const before = messages
    const history: Message[] = [...messages, { role: 'user', content }]
    setMessages([...history, { role: 'assistant', content: '' }])
    setInput('')
    setNotice(null)
    setStreaming(true)
    const ac = new AbortController()
    abortRef.current = ac
    let finished = false
    let reply = ''
    try {
      const res = await postChat(JSON.stringify({ messages: history, leadSent }), ac.signal)
      if (!res.ok || !res.body) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null
        setMessages(before)
        setInput(content)
        setNotice({ text: err?.error ?? OFFLINE, form: true })
        return
      }
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        const { events, rest } = splitSSE(buffer + decoder.decode(value, { stream: true }))
        buffer = rest
        for (const data of events) {
          let e: StreamEvent
          try {
            e = JSON.parse(data)
          } catch {
            continue
          }
          if (e.type === 'text') {
            reply += e.v
            appendToLast(e.v)
          } else if (e.type === 'replace') {
            reply = e.v
            replaceLast(e.v)
          } else if (e.type === 'lead') {
            if (e.ok) setLeadSent(true)
            else setNotice({ text: 'Your details did not reach James. Please use the contact form.', form: true })
          } else if (e.type === 'error') setNotice((n) => (n?.form ? n : { text: LOST, form: false }))
          else if (e.type === 'done') finished = true
        }
      }
      if (!finished) setNotice((n) => (n?.form ? n : { text: LOST, form: false }))
    } catch {
      if (!ac.signal.aborted) {
        // A network or CORS failure never reached the assistant: restore the message like an error reply.
        setMessages(before)
        setInput(content)
        setNotice({ text: UNREACHABLE, form: true })
      }
    } finally {
      abortRef.current = null
      setStreaming(false)
      setMessages((m) => (m[m.length - 1]?.role === 'assistant' && !m[m.length - 1].content ? m.slice(0, -1) : m))
      setAnnounce('')
      if (finished && reply.trim()) requestAnimationFrame(() => setAnnounce(reply))
    }
  }

  // A visitor's own minimize sticks; scrolling only shrinks the launcher while they read.
  const compact = mini || scrolled
  const showStarters = !messages.some((m) => m.role === 'user')

  // Portaled to <body> so the mobile sheet can make the rest of the page inert.
  return createPortal(
    <div ref={rootRef}>
      {!open && (
        <div className="chat-launcher fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex items-center gap-2 sm:right-5 sm:bottom-5">
          {/* Stays mounted and fades out, so collapsing on scroll animates instead of jumping. */}
          <button
            ref={minimizeRef}
            type="button"
            onClick={() => setMinimized(true)}
            className={`flex size-8 items-center justify-center rounded-full bg-canvas text-fg-3 shadow-[0_2px_10px_rgb(11_14_31/0.18)] transition-[opacity,scale,visibility] duration-300 ease-out motion-reduce:transition-none hover:text-fg ${compact ? 'invisible scale-75 opacity-0' : ''}`}
            aria-label="Minimize chat button"
          >
            <X className="size-4" />
          </button>
          <button
            ref={launcherRef}
            type="button"
            onClick={openPanel}
            className={`chat-button transition-[padding] duration-300 ease-out motion-reduce:transition-none ${compact ? 'px-3.5' : 'px-5'}`}
            aria-haspopup="dialog"
          >
            <Pair className="size-7 shrink-0" />
            {/* The label folds to zero width (0fr grid track) but stays in the DOM as the button's name. */}
            <span
              className={`grid transition-[grid-template-columns,opacity,margin] duration-300 ease-out motion-reduce:transition-none ${compact ? 'grid-cols-[0fr] opacity-0' : 'ml-2.5 grid-cols-[1fr]'}`}
            >
              <span className="overflow-hidden whitespace-nowrap">Ask about my work</span>
            </span>
          </button>
        </div>
      )}

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal={sheet}
          aria-labelledby="chat-title"
          onKeyDown={(e) => e.key === 'Escape' && close()}
          tabIndex={-1}
          className={`chat-panel ${closing ? 'is-closing' : ''} fixed inset-0 z-50 flex flex-col focus:outline-none sm:inset-auto sm:right-5 sm:bottom-5 sm:h-[min(660px,calc(100dvh-2.5rem))] sm:w-[410px]`}
        >
          <div className="chat-body">
            <p className="sr-only" aria-live="polite">
              {announce}
            </p>
            <div className="chat-head">
              <Pair className={`size-9 shrink-0 ${streaming ? 'busy' : ''}`} />
              <div className="min-w-0 flex-1">
                <p id="chat-title" className="text-lg leading-tight font-semibold tracking-[-0.025em]">
                  James&rsquo;s assistant
                </p>
                <p className="mt-0.5 text-[13px] text-pale">AI assistant. James follows up by email.</p>
              </div>
              <button type="button" onClick={close} className="grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-white/15" aria-label="Close chat">
                <X className="size-5" />
              </button>
            </div>

            <div
              ref={listRef}
              className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5 [scrollbar-color:var(--color-line-strong)_transparent] [scrollbar-width:thin]"
            >
              <p className={showStarters ? 'chat-hello' : 'text-[15px] leading-relaxed whitespace-pre-wrap text-fg-2'}>{GREETING}</p>
              {messages.map((m, i) =>
                m.role === 'user' ? (
                  <p key={i} className="chat-msg ml-auto w-fit max-w-[85%] rounded-[1.25rem] rounded-br-md bg-accent px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap text-white">
                    {m.content}
                  </p>
                ) : (
                  <p key={i} className="chat-msg text-[15px] leading-relaxed whitespace-pre-wrap text-fg-2">
                    {m.content ? (
                      <Rendered text={m.content} />
                    ) : (
                      <span className="inline-flex items-center gap-2 text-fg-3">
                        <Pair className="busy size-6 text-accent" />
                        Thinking&hellip;
                      </span>
                    )}
                  </p>
                ),
              )}
              {showStarters && (
                <div className="grid gap-2 pt-2">
                  <a href={ENQUIRY} className="chat-starter is-lead">
                    <span>
                      Send James your project
                      <span className="block text-[13px] font-normal text-fg-2">A few taps, one sentence, your name and email</span>
                    </span>
                    <ArrowRight className="arrow size-4" aria-hidden />
                  </a>
                  {STARTERS.map((t, i) => (
                    <button key={t} type="button" className="chat-starter" style={{ '--i': i } as CSSProperties} onClick={() => send(t)}>
                      {t}
                      <ArrowRight className="arrow size-4" aria-hidden />
                    </button>
                  ))}
                </div>
              )}
              {notice && (
                <p className="text-sm text-fg-3" role="status">
                  {notice.text}{' '}
                  {notice.form && (
                    <a href={`${SITE}/#contact`} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-fg">
                      Open the contact form
                    </a>
                  )}
                </p>
              )}
            </div>

            <div className="shrink-0 bg-page shadow-[0_-1px_0_var(--color-line)]">
              {/* A new tab here, so the conversation is still open behind it. */}
              {!showStarters && !leadSent && (
                <a href={ENQUIRY} target="_blank" rel="noopener" className="chat-nudge w-fit">
                  Send James your project
                  <ArrowRight className="arrow size-4" aria-hidden />
                </a>
              )}
              <form
                className="px-4 pt-2 pb-2.5"
                onSubmit={(e) => {
                  e.preventDefault()
                  send(input)
                }}
              >
                <label htmlFor="chat-input" className="sr-only">
                  Your message
                </label>
                <div className="relative flex rounded-full bg-canvas shadow-[inset_0_0_0_1px_var(--color-line-strong)] transition-shadow duration-150 focus-within:shadow-[inset_0_0_0_2px_var(--color-accent)]">
                  <input
                    id="chat-input"
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    maxLength={2000}
                    disabled={streaming}
                    enterKeyHint="send"
                    placeholder="Ask about projects or availability"
                    className="h-13 min-w-0 flex-1 bg-transparent pr-14 pl-5 text-base placeholder:text-fg-4 focus:outline-none disabled:opacity-60"
                    autoComplete="off"
                  />
                  {streaming ? (
                    <button
                      ref={stopRef}
                      type="button"
                      onClick={() => abortRef.current?.abort()}
                      aria-label="Stop reply"
                      className="absolute right-1.5 bottom-1.5 grid size-10 place-items-center rounded-full bg-muted transition-colors hover:bg-line"
                    >
                      <span className="size-2.5 rounded-[2px] bg-current" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!input.trim()}
                      aria-label="Send message"
                      className="absolute right-1.5 bottom-1.5 grid size-10 place-items-center rounded-full bg-accent text-white transition-[background-color,scale] duration-150 hover:bg-accent-hover active:scale-90 disabled:cursor-not-allowed disabled:bg-muted disabled:text-fg-4"
                    >
                      <ArrowUp className="size-5" />
                    </button>
                  )}
                </div>
              </form>
              <p className="px-5 pb-[max(1rem,env(safe-area-inset-bottom))] text-xs text-fg-4 sm:pb-4">
                Messages are processed by an AI provider.{' '}
                <a href={`${SITE}/privacy/`} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-fg">
                  Privacy
                </a>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}

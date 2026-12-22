import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, CalendarDays, Check, Copy, Mail, MapPin, Share2, UserPlus } from 'lucide-react'
import { Toaster } from '@/components/toast'
import { toast } from '@/lib/toast'
import { AsciiPortrait } from '@/components/ascii-portrait'
import { BrandIcon } from '@/components/brand-icons'
import { ChatWidget } from '@/components/chat-widget'
import { Logo } from '@/components/logo'
import { Pair } from '@/components/pair'
import { Work } from '@/components/work'
import { openChat } from '@/lib/chat'
import commits from '@/contributions.json'
import { profile, projects, socials } from '@/data'

/** One column for phones: who, how to reach me, then links as tiles big enough for a thumb. From 1024px the
 *  "who" half stays put on the left while the tiles scroll. */
export default function App() {
  // The chat needs the browser (it reads the screen size and storage), so it joins after the page is up.
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  return (
    <>
      <div className="page">
        <header className="who ground ground-peri">
          <Cover />
          <Intro />
          <Actions />
        </header>
        <main className="sheet rest min-w-0">
          <div>
          <Links />
          <Section title="Selected work" action={<More href={`${profile.site}/work/`}>See all {projects.length}</More>}>
            <Work projects={projects} />
          </Section>
          <Section title="Live demos" action={<More href={profile.demos}>All demos</More>}>
            <a href={`${profile.demos}sales/`} target="_blank" rel="noopener" className="tile settle ground ground-dusk !gap-0 !p-2.5">
              <span className="block overflow-hidden rounded-[14px]">
              <img
                src="/demos/order-assistant-800.webp"
                width={800}
                height={500}
                alt=""
                loading="lazy"
                decoding="async"
                className="zoom-out aspect-[16/10] w-full object-cover object-top"
              />
              </span>
              <TileText label="Try my chat order assistant" sub="Order, pay in test mode, build your own shop" className="px-2.5 pt-3.5 pb-2" />
            </a>
            <p className="text-[13px] leading-relaxed text-fg-4">
              Sample shop, test payments, not client work. Photos in the screenshot are from Wikimedia Commons;{' '}
              <a href={`${profile.demos}sales/#credits`} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-fg">
                credits
              </a>
              .
            </p>
          </Section>
          </div>
        </main>
      </div>
      <Footer />
      {ready && <ChatWidget />}
      <Toaster />
    </>
  )
}

// The whole head in profile, nudged so the eye sits a little above the middle of the cover.
const FACE = { fx: 0.55, fy: 0.42, cx: 0.5, cy: 0.45, zoom: 1 }

/** The portrait, always as ASCII, with the wordmark and Share on top of it. */
function Cover() {
  async function share() {
    const data = { title: profile.name, text: profile.role, url: location.href }
    if (navigator.share) {
      // User cancelling the share sheet rejects; nothing to report.
      await navigator.share(data).catch(() => {})
      return
    }
    await copy(location.href, 'Link copied')
  }

  return (
    <div className="face">
      <AsciiPortrait src="/cover-ascii.jpg" ink="dark" intensity={1.7} alive focus={FACE} className="cover-ascii absolute inset-x-0 bottom-0 h-[calc(100%-max(3.75rem,env(safe-area-inset-top)+3rem))] w-full" />
      <a href={profile.site} aria-label="sitsit.dev, my portfolio" className="brand">
        <Logo className="h-7 w-auto" />
      </a>
      <button type="button" onClick={share} aria-label="Share this page" className="btn share size-11 bg-white/50 !p-0 hover:bg-white/80">
        <Share2 />
      </button>
    </div>
  )
}

function Intro() {
  return (
    <>
      <h1 className="enter text-[clamp(2.6rem,11.5vw,3.25rem)] leading-none tracking-[-0.045em]">{profile.name}</h1>
      <p className="enter mt-2 text-[20px] leading-tight font-medium tracking-[-0.02em] text-fg-2">{profile.role}</p>
      <p className="enter mt-4 text-[17px] leading-relaxed text-fg-2">{profile.bio}</p>
      <p className="mt-3 flex flex-wrap items-center gap-x-1.5 text-[14px] text-fg-2">
        <MapPin className="size-3.5" aria-hidden />
        {profile.location}
      </p>
    </>
  )
}

function Actions() {
  const [copied, setCopied] = useState(false)

  async function copyEmail() {
    if (await copy(profile.email, 'Email copied')) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <section aria-label="Get in touch" className="enter mt-6 flex flex-col gap-2.5">
      <p className="text-[14px] font-medium text-fg">{profile.availability}</p>
      <a href={profile.booking} target="_blank" rel="noopener" className="btn btn-signal btn-lg w-full">
        <CalendarDays />
        Book a 15-min intro call
      </a>
      <button type="button" data-chat="" onClick={openChat} className="btn btn-lg btn-night w-full">
        <Pair className="!size-6" />
        Ask my AI assistant
      </button>
      <div className="grid grid-cols-3 gap-2.5">
        <a href={`mailto:${profile.email}?subject=Project%20inquiry`} className="action">
          <Mail />
          Email
        </a>
        <button type="button" onClick={copyEmail} className="action">
          {copied ? <Check /> : <Copy />}
          {copied ? 'Copied' : 'Copy email'}
        </button>
        <a href="/james-carl-sitsit.vcf" className="action">
          <UserPlus />
          Save contact
        </a>
      </div>
    </section>
  )
}

const since = new Date(commits.from + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const SHADES = ['#1a2152', '#2f3f9e', '#4f66ee', '#8d9dff', '#e0e5ff']
const level = (n: number) => (n === 0 ? 0 : n < 5 ? 1 : n < 15 ? 2 : n < 35 ? 3 : 4)

/** The calendar as one path per shade. A grid of 300 elements cost slow phones half a second of layout. */
function Calendar({ lit }: { lit: boolean }) {
  return (
    <svg aria-hidden viewBox={`0 0 ${commits.weeks.length * 10 - 2} 68`} strokeWidth="2" strokeLinejoin="round">
      {SHADES.map((shade, l) => {
        const d = commits.weeks
          .flatMap((week, w) =>
            week.map((n, i) => ((lit ? level(n) : 0) === l ? `M${w * 10 + 1} ${((w === 0 ? commits.firstWeekday : 0) + i) * 10 + 1}h6v6h-6z` : '')),
          )
          .join('')
        return d && <path key={l} d={d} fill={shade} stroke={shade} />
      })}
    </svg>
  )
}

function Links() {
  const [github, ...rest] = [...socials].sort((a, b) => Number(b.id === 'github') - Number(a.id === 'github'))
  return (
    <section aria-label="Links" className="grid grid-cols-2 gap-3">
      <a href={profile.site} className="tile ground ground-accent col-span-2">
        <Logo className="h-[clamp(3.25rem,16vw,5rem)] w-auto self-start" />
        <TileText label="Portfolio" sub="sitsit.dev" />
      </a>
      {rest.map((s, i) => (
        <a key={s.id} href={s.href} target="_blank" rel="noopener me" className={`tile ${i % 2 ? 'swing-r' : 'swing-l'}`}>
          <BrandIcon id={s.id} />
          <TileText label={s.label} sub={s.handle} />
        </a>
      ))}
      <a href={github.href} target="_blank" rel="noopener me" className="tile settle ground ground-night col-span-2">
        <span className="weeks">
          <Calendar lit={false} />
          <span className="weeks-lit">
            <Calendar lit />
          </span>
        </span>
        <TileText label={github.label} sub={`${commits.total.toLocaleString('en-US')} contributions since ${since}`} />
      </a>
    </section>
  )
}

function TileText({ label, sub, className = '' }: { label: string; sub: string; className?: string }) {
  return (
    <span className={`tile-text ${className}`}>
      <span className="min-w-0">
        <b>{label}</b>
        <small>{sub}</small>
      </span>
      <ArrowUpRight aria-hidden />
    </span>
  )
}

function More({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className="-my-3 inline-flex min-h-11 items-center gap-1 text-[15px] font-medium text-fg transition-colors hover:text-accent"
    >
      {children}
      <ArrowUpRight className="size-4" aria-hidden />
    </a>
  )
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex items-baseline justify-between">
        <h2 className="slide-x text-[30px] leading-tight tracking-[-0.04em]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

/** The page signs off in the wordmark, as sitsit.dev does: it draws itself in when it scrolls into view. */
function Footer() {
  const ref = useRef<HTMLAnchorElement>(null)
  const [view, setView] = useState<'wait' | 'in'>('wait')
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setView('in'), io.disconnect()), { threshold: 0.3 })
    io.observe(ref.current!)
    return () => io.disconnect()
  }, [])
  return (
    <footer className="sheet ground ground-accent overflow-clip px-5 pt-12 pb-[max(6rem,calc(env(safe-area-inset-bottom)+5rem))] lg:pt-20">
      <div className="mx-auto max-w-[31.5rem] lg:max-w-[72rem]">
        <a ref={ref} href={profile.site} aria-label="sitsit.dev, my portfolio" data-view={view} className="block">
          <Logo className="h-auto w-full" />
        </a>
        <p className="mt-8 flex flex-wrap items-center justify-between gap-x-6 text-[14px] text-pale">
          <span>
            © {new Date().getFullYear()} {profile.name}
          </span>
          <a href={`${profile.site}/privacy/`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
            Privacy
          </a>
        </p>
      </div>
    </footer>
  )
}

async function copy(text: string, message: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast(message)
    return true
  } catch {
    toast("Couldn't copy. Long-press the address instead.", { error: true })
    return false
  }
}

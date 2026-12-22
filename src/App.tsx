import { useState, type ReactNode } from 'react'
import { ArrowUpRight, CalendarDays, Check, Copy, Mail, MapPin, Share2, Sparkles, UserPlus } from 'lucide-react'
import { Toaster } from '@/components/toast'
import { toast } from '@/lib/toast'
import { AsciiPortrait } from '@/components/ascii-portrait'
import { BrandIcon } from '@/components/brand-icons'
import { AiGlow } from '@/components/ai-glow'
import { ChatWidget } from '@/components/chat-widget'
import { Logo } from '@/components/logo'
import { Work } from '@/components/work'
import { openChat } from '@/lib/chat'
import commits from '@/contributions.json'
import { profile, projects, socials } from '@/data'

/** One column for phones: who, how to reach me, then links as tiles big enough for a thumb. From 1024px the
 *  "who" half stays put on the left while the tiles scroll. */
export default function App() {
  return (
    <>
      <div className="page">
        <header className="who">
          <Cover />
          <Intro />
          <Actions />
        </header>
        <main className="flex min-w-0 flex-col gap-11">
          <Links />
          <Section title="Selected work" action={<More href={`${profile.site}/work/`}>See all {projects.length}</More>}>
            <Work projects={projects} />
          </Section>
          <Section title="Live demos" action={<More href={profile.demos}>All demos</More>}>
            <a href={`${profile.demos}sales/`} target="_blank" rel="noopener" className="tile rise !gap-0 !p-2">
              <img
                src="/demos/order-assistant-800.webp"
                width={800}
                height={500}
                alt=""
                loading="lazy"
                decoding="async"
                className="aspect-[16/10] w-full rounded-[14px] object-cover object-top"
              />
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
          <footer className="text-[13px] text-fg-4">
            © {new Date().getFullYear()} {profile.name}
          </footer>
        </main>
      </div>
      <ChatWidget />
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
      <AsciiPortrait src="/cover-ascii.jpg" ink="dark" intensity={1.25} alive focus={FACE} className="cover-ascii absolute inset-0 size-full" />
      <a href={profile.site} aria-label="sitsit.dev, my portfolio" className="brand">
        <Logo className="h-7 w-auto" />
      </a>
      <button type="button" onClick={share} aria-label="Share this page" className="btn btn-secondary share size-11 !p-0">
        <Share2 />
      </button>
    </div>
  )
}

function Intro() {
  return (
    <>
      <h1 className="text-[clamp(2.6rem,11.5vw,3.25rem)] leading-none tracking-[-0.045em]">{profile.name}</h1>
      <p className="mt-2 text-[20px] leading-tight font-medium tracking-[-0.02em] text-fg-4">{profile.role}</p>
      <p className="mt-4 text-[17px] leading-relaxed text-fg-2">{profile.bio}</p>
      <p className="mt-3 flex flex-wrap items-center gap-x-1.5 text-[14px] text-fg-3">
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
    <section aria-label="Get in touch" className="mt-6 flex flex-col gap-2.5">
      <p className="text-[14px] font-medium text-fg">{profile.availability}</p>
      <a href={profile.booking} target="_blank" rel="noopener" className="btn btn-primary btn-lg w-full">
        <CalendarDays />
        Book a 15-min intro call
      </a>
      <AiGlow className="w-full">
        <button type="button" onClick={openChat} className="btn btn-lg w-full bg-canvas text-fg hover:bg-subtle">
          <Sparkles className="text-accent" />
          Ask my AI assistant
        </button>
      </AiGlow>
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
const SHADES = ['#e4e4e8', '#d5dafa', '#9fabf0', '#6577e4', '#3b4fd8']
const level = (n: number) => (n === 0 ? 0 : n < 5 ? 1 : n < 15 ? 2 : n < 35 ? 3 : 4)

/** The calendar as one path per shade. A grid of 300 elements cost slow phones half a second of layout. */
const weekPaths = SHADES.map((_, l) =>
  commits.weeks
    .flatMap((week, w) =>
      week.map((n, d) => (level(n) === l ? `M${w * 10 + 1} ${((w === 0 ? commits.firstWeekday : 0) + d) * 10 + 1}h6v6h-6z` : '')),
    )
    .join(''),
)

function Links() {
  const [github, ...rest] = [...socials].sort((a, b) => Number(b.id === 'github') - Number(a.id === 'github'))
  return (
    <section aria-label="Links" className="grid grid-cols-2 gap-3">
      <a href={profile.site} className="tile tile-blue col-span-2">
        <Logo className="h-[clamp(3.25rem,16vw,5rem)] w-auto self-start" />
        <TileText label="Portfolio" sub="sitsit.dev" />
      </a>
      {rest.map((s) => (
        <a key={s.id} href={s.href} target="_blank" rel="noopener me" className="tile rise">
          <BrandIcon id={s.id} />
          <TileText label={s.label} sub={s.handle} />
        </a>
      ))}
      <a href={github.href} target="_blank" rel="noopener me" className="tile rise col-span-2">
        <svg aria-hidden className="weeks" viewBox={`0 0 ${commits.weeks.length * 10 - 2} 68`} strokeWidth="2" strokeLinejoin="round">
          {weekPaths.map((d, l) => (
            <path key={l} d={d} fill={SHADES[l]} stroke={SHADES[l]} />
          ))}
        </svg>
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
    <section className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[26px] leading-tight tracking-[-0.035em]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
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

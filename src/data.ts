// Single place to edit profile content. Sourced from github.com/JamS1t + sitsit.dev.
export const profile = {
  name: 'James Carl Sitsit',
  role: 'AI-native product engineer',
  location: 'Eastern Visayas, Philippines (UTC+8)',
  bio: 'I build and ship AI-native products that make it to production, and care most about the part after the demo.',
  availability: 'Open to selected projects',
  email: 'jamescarlsitsit@gmail.com',
  site: 'https://sitsit.dev',
  booking: 'https://cal.com/sitsit.dev/intro',
  demos: 'https://demos.sitsit.dev/',
}

export type Social = 'github' | 'linkedin' | 'instagram'

export const socials: { id: Social; label: string; handle: string; href: string }[] = [
  { id: 'linkedin', label: 'LinkedIn', handle: 'in/james-carl-sitsit', href: 'https://www.linkedin.com/in/james-carl-sitsit' },
  { id: 'github', label: 'GitHub', handle: '@JamS1t', href: 'https://github.com/JamS1t' },
  { id: 'instagram', label: 'Instagram', handle: '@jamescarlsitsit', href: 'https://www.instagram.com/jamescarlsitsit/' },
]

// Mirrors src/data/projects.ts on sitsit.dev (names, taglines, statuses).
// Reels and posters are phone-sized copies in public/work/ (800px, 30fps H.264; see README), not sitsit.dev's 1600px masters.
export type Project = {
  name: string
  tagline: string
  status: 'Live' | 'Maintained' | 'Shipped' | 'Building' | 'Idea'
  href: string
  image?: string
  video?: string
}

const work = (slug: string) => `https://sitsit.dev/work/${slug}`
const media = (file: string) => `/work/${file}`

export const projects: Project[] = [
  {
    name: 'AlgoLens',
    tagline: 'AI pre-post reviewer that scores and rewrites posts for X',
    status: 'Live',
    href: work('algolens/'),
    image: media('algolens.webp'),
    video: media('algolens.mp4'),
  },
  {
    name: 'GranTyping',
    tagline: 'Free 3D racing game where your typing is the throttle',
    status: 'Live',
    href: work('grantyping/'),
    image: media('grantyping.webp'),
    video: media('grantyping.mp4'),
  },
  {
    name: 'MutualLink',
    tagline: 'Loans, savings, and collections for a multi-purpose cooperative',
    status: 'Building',
    href: work('mutuallink/'),
    image: media('mutuallink.webp'),
    video: media('mutuallink.mp4'),
  },
  {
    name: 'Concordance',
    tagline: 'A local-first memory vault that answers from what you saved',
    status: 'Shipped',
    href: work('concordance/'),
    image: media('concordance.webp'),
    video: media('concordance.mp4'),
  },
  {
    name: 'ClaudeBar',
    tagline: 'Always-on Claude Code usage dock for Windows',
    status: 'Shipped',
    href: work('claudebar/'),
    image: media('claudebar.webp'),
    video: media('claudebar.mp4'),
  },
  {
    name: 'Cashi',
    tagline: 'Android app that reads GCash receipts and balances the day',
    status: 'Building',
    href: work('cashi/'),
    image: media('cashi.webp'),
    video: media('cashi.mp4'),
  },
  {
    name: 'Tripleword',
    tagline: 'Android app that scores a real word tile board game from a photo',
    status: 'Building',
    href: work('tripleword/'),
    image: media('tripleword.webp'),
    video: media('tripleword.mp4'),
  },
  {
    name: 'CERPSYS',
    tagline: 'Modular cloud ERP for Philippine small businesses',
    status: 'Maintained',
    href: work('cerpsys/'),
  },
  {
    name: 'Beat Engine',
    tagline: 'Engine that turns music into on-beat, follow-along video',
    status: 'Building',
    href: work('beat-engine/'),
  },
]

const SEEN = 'intro'
const SKIP = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const

/** Ends the loader in index.html once the page is rendered. First visit in a tab: let the wordmark finish drawing,
 *  then fly it into the header. Repeat visits, reduced motion, or any tap, key or scroll: straight to the page. */
export function endIntro() {
  const intro = document.getElementById('intro')
  const logo = intro?.querySelector<SVGElement>('.logo')
  if (!intro || !logo) return
  const end = () => {
    intro.remove()
    SKIP.forEach((e) => removeEventListener(e, end))
  }
  let seen = false
  try {
    seen = sessionStorage.getItem(SEEN) === '1'
    sessionStorage.setItem(SEEN, '1')
  } catch {
    // Storage blocked: the intro just plays on every visit.
  }
  if (seen || matchMedia('(prefers-reduced-motion: reduce)').matches) return end()
  SKIP.forEach((e) => addEventListener(e, end, { passive: true }))
  setTimeout(end, 4000) // never trap the page behind it

  Promise.all(logo.getAnimations({ subtree: true }).map((a) => a.finished))
    .then(() => {
      const home = document.querySelector('.brand .logo')
      if (!home || !intro.isConnected) return end()
      const a = logo.getBoundingClientRect()
      const b = home.getBoundingClientRect()
      intro.classList.add('go')
      logo.style.transformOrigin = '0 0'
      logo.animate(
        { transform: ['none', `translate(${b.x - a.x}px, ${b.y - a.y}px) scale(${b.width / a.width})`] },
        { duration: 420, easing: 'cubic-bezier(0.6, 0, 0.1, 1)', fill: 'forwards' },
      ).onfinish = end
    })
    .catch(end)
}

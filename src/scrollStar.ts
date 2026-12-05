/**
 * Keeps the chrome star (#scroll-star in index.html) centred on the page
 * scrollbar's thumb. It spins slowly on its own and turns further as you
 * scroll. With reduced motion it follows the thumb without spinning.
 */
const SCROLLER = '.astryx-layout-content'
const SPIN_DEG_PER_SEC = 40
const SCROLL_DEG_PER_PX = 0.35
const MIN_THUMB = 24 // Chromium never draws the thumb shorter than about this

export function startScrollStar() {
  const star = document.getElementById('scroll-star')
  if (!star) return
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  const size = star.offsetWidth || 26

  const frame = (now: number) => {
    const el = document.querySelector<HTMLElement>(SCROLLER)
    if (el) {
      const { scrollTop, scrollHeight, clientHeight } = el
      const range = scrollHeight - clientHeight
      const scrollable = range > 1
      star.classList.toggle('is-visible', scrollable)
      if (scrollable) {
        const top = el.getBoundingClientRect().top
        const thumb = Math.max(MIN_THUMB, (clientHeight * clientHeight) / scrollHeight)
        const centre = top + (scrollTop / range) * (clientHeight - thumb) + thumb / 2
        const spin = reduceMotion ? 0 : (now / 1000) * SPIN_DEG_PER_SEC + scrollTop * SCROLL_DEG_PER_PX
        star.style.transform = `translateY(${centre - size / 2}px) rotate(${spin % 360}deg)`
      }
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

/**
 * Hides the loading screen from index.html once the page has loaded.
 * It stays at least 2.5 s (so the intro video is seen) and at most 4 s,
 * then fades out. Afterwards the animated page background is allowed to load.
 */
const MIN_MS = 2500
const MAX_MS = 4000

export function startSplash() {
  const root = document.documentElement
  const splash = document.getElementById('splash')
  const skipped = !splash || root.classList.contains('no-splash')

  let done = false
  const finish = () => {
    if (done) return
    done = true
    root.classList.add('bg-ready')
    if (skipped) {
      splash?.remove()
      return
    }
    try {
      sessionStorage.setItem('splash-seen', '1')
    } catch {
      // storage can be blocked; the splash will just show again next time
    }
    splash.classList.add('is-hidden')
    setTimeout(() => splash.remove(), 700)
  }

  // performance.now() counts from the start of navigation
  const afterLoad = () => setTimeout(finish, skipped ? 0 : Math.max(0, MIN_MS - performance.now()))
  if (document.readyState === 'complete') afterLoad()
  else window.addEventListener('load', afterLoad, { once: true })
  if (!skipped) setTimeout(finish, Math.max(0, MAX_MS - performance.now()))
}

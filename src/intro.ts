/**
 * Opening screen for pages made at /create, shown over the page once per visit:
 * the page's logo or name, or the owner's own picture or short video.
 * Plain DOM like the RTPMN loading screen (index.html styles #intro), so it can
 * cover the page from the first frame. Click anywhere to skip.
 */
import { accentPalette, fillGradient } from './accent'
import { CHROME_STOPS } from './badgeArt'

export type IntroOptions = {
  kind: 'name' | 'media'
  name: string
  logo?: string
  media?: string
  mediaType?: 'image' | 'video'
  accent?: string
}

const STILL_MS = 2400
const MAX_VIDEO_MS = 10_000

/** Shows the opening screen; returns a function that closes it early. */
export function playIntro(o: IntroOptions): () => void {
  document.getElementById('intro')?.remove()
  const el = document.createElement('div')
  el.id = 'intro'
  el.setAttribute('role', 'presentation')
  el.style.setProperty('--intro-fill', fillGradient(o.accent ? accentPalette(o.accent).fill : CHROME_STOPS))

  let done = false
  const timers: number[] = []
  const close = () => {
    if (done) return
    done = true
    timers.forEach(clearTimeout)
    el.classList.add('is-hidden')
    setTimeout(() => el.remove(), 700)
  }
  const closeIn = (ms: number) => timers.push(window.setTimeout(close, ms))

  if (o.kind === 'media' && o.media && o.mediaType === 'video') {
    const v = document.createElement('video')
    v.src = o.media
    v.muted = true
    v.autoplay = true
    v.playsInline = true
    v.className = 'intro-media'
    v.onended = close
    v.onerror = close
    el.append(v)
    closeIn(MAX_VIDEO_MS)
  } else if (o.kind === 'media' && o.media) {
    const img = document.createElement('img')
    img.src = o.media
    img.alt = ''
    img.className = 'intro-media'
    img.onerror = close
    el.append(img)
    closeIn(STILL_MS)
  } else if (o.logo) {
    const img = document.createElement('img')
    img.src = o.logo
    img.alt = o.name
    img.className = 'intro-logo'
    el.append(img)
    closeIn(STILL_MS)
  } else {
    const h = document.createElement('p')
    h.className = 'intro-name'
    h.textContent = o.name || 'Portfolio'
    el.append(h)
    closeIn(STILL_MS)
  }

  el.addEventListener('click', close)
  document.body.append(el)
  return close
}

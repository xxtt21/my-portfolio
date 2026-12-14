/**
 * Badge artwork drawn on a 2D canvas. Shared by the 3D lanyard (as a texture)
 * and the static badge image used on phones and with reduced motion.
 * No three.js here, so the static badge never pulls in the 3D bundle.
 */
import { useEffect, useState } from 'react'
import type { Stop } from './accent'

export const CARD_W = 640
export const CARD_H = 900

export type BadgeArt = {
  name: string
  role: string
}

/** Iridescent chrome stops, matching the site theme's chrome fill. */
export const CHROME_STOPS: Stop[] = [
  [0, '#f4f4f5'],
  [0.14, '#d4d4d8'],
  [0.28, '#c7d2fe'],
  [0.42, '#a5f3fc'],
  [0.56, '#fbcfe8'],
  [0.7, '#fde68a'],
  [0.84, '#e4e4e7'],
  [1, '#fafafa'],
]

/** A chrome gradient running from (x0, y0) to (x1, y1). */
export function chrome(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: Stop[] = CHROME_STOPS,
) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1)
  for (const [at, color] of stops) g.addColorStop(at, color)
  return g
}

/** Draws an image into a rounded box, cropped to fill it (like object-fit: cover). */
export function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const sw = w / scale
  const sh = h / scale
  const sx = (img.naturalWidth - sw) / 2
  const sy = Math.max(0, (img.naturalHeight - sh) * 0.3) // bias towards the top, where faces usually are
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.clip()
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
  ctx.restore()
}

/** Loads an image; resolves to null if it is missing or fails. */
export function useImage(src?: string) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    if (!src) return
    let alive = true
    const el = new Image()
    el.decoding = 'async'
    // Photos from /create live on the Blob domain; without CORS they would taint the canvas.
    el.crossOrigin = 'anonymous'
    el.onload = () => alive && setImg(el)
    el.onerror = () => alive && setImg(null)
    el.src = src
    return () => {
      alive = false
    }
  }, [src])
  // No source: no image, even if an earlier one had loaded.
  return src ? img : null
}

/** Logo files in public/: the wordmark for large spots, the "a" mark for small ones. */
export const LOGO_SRC = '/logo.webp'
export const MARK_SRC = '/logo-mark.webp'

/**
 * What the badge is branded with: a wordmark on the card, a round mark on the strap
 * (initials without one) and the colours of the chrome parts.
 */
export type BadgeLook = { logo?: string; mark?: string; stops?: Stop[] }

/** The site owner's own badge. */
export const OWNER_LOOK: BadgeLook = { logo: LOGO_SRC, mark: MARK_SRC }

/** Draws an image centred inside a box, keeping its proportions (like object-fit: contain). */
function drawContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  align: 'left' | 'center' = 'center',
) {
  const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight)
  const dw = img.naturalWidth * scale
  const dh = img.naturalHeight * scale
  const dx = align === 'left' ? x : x + (w - dw) / 2
  ctx.drawImage(img, dx, y + (h - dh) / 2, dw, dh)
}

/**
 * The small round logo used on the strap: a dark disc holding the "a" mark.
 * Falls back to the initials until the mark image has loaded.
 */
export function drawMark(
  ctx: CanvasRenderingContext2D,
  mark: HTMLImageElement | null,
  cx: number,
  cy: number,
  r: number,
  monogram: string,
) {
  ctx.save()
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#18181b'
  ctx.beginPath()
  ctx.arc(cx, cy, r - 2, 0, Math.PI * 2)
  ctx.fill()
  if (mark) {
    const s = (r - 2) * 1.5
    drawContain(ctx, mark, cx - s / 2, cy - s / 2, s, s)
  } else {
    ctx.fillStyle = '#fafafa'
    ctx.font = `900 ${Math.round(r)}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(monogram.toUpperCase(), cx, cy + 1)
  }
  ctx.restore()
}

/** Draws the card face into a CARD_W x CARD_H area starting at the current origin. */
export function drawCardFace(
  ctx: CanvasRenderingContext2D,
  { name, role }: BadgeArt,
  img: HTMLImageElement | null,
  logo: HTMLImageElement | null = null,
  stops: Stop[] = CHROME_STOPS,
) {
  const w = CARD_W
  const h = CARD_H
  const pad = 44

  // background
  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, '#18181b')
  g.addColorStop(1, '#09090b')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  // faint iridescent sheen across the dark card
  ctx.save()
  ctx.globalAlpha = 0.14
  ctx.fillStyle = chrome(ctx, 0, 0, w, h, stops)
  ctx.fillRect(0, 0, w, h)
  ctx.restore()

  // thin chrome rim
  ctx.save()
  ctx.strokeStyle = chrome(ctx, 0, h, w, 0, stops)
  ctx.lineWidth = 6
  ctx.globalAlpha = 0.85
  ctx.beginPath()
  ctx.roundRect(3, 3, w - 6, h - 6, 36)
  ctx.stroke()
  ctx.restore()

  // chrome bar at the top
  ctx.fillStyle = chrome(ctx, 0, 0, w, 0, stops)
  ctx.fillRect(0, 0, w, 18)

  // clip slot
  ctx.fillStyle = '#000000aa'
  ctx.beginPath()
  ctx.roundRect(w / 2 - 60, 42, 120, 22, 11)
  ctx.fill()

  // photo (or placeholder until public/me.jpg exists)
  const px = pad
  const py = 92
  const pw = w - pad * 2
  const ph = 500
  if (img) {
    drawCover(ctx, img, px, py, pw, ph, 24)
  } else {
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(px, py, pw, ph, 24)
    ctx.clip()
    ctx.fillStyle = '#27272a'
    ctx.fillRect(px, py, pw, ph)
    ctx.fillStyle = '#3f3f46'
    ctx.beginPath()
    ctx.arc(w / 2, py + ph * 0.38, 90, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(w / 2, py + ph + 40, 190, 190, 0, Math.PI, 0)
    ctx.fill()
    ctx.restore()
  }

  // name: shrink to fit the width, wrap to two lines if still too long
  ctx.fillStyle = '#fafafa'
  let size = 64
  const maxW = w - pad * 2
  const text = name.toUpperCase()
  ctx.font = `800 ${size}px system-ui, sans-serif`
  while (ctx.measureText(text).width > maxW && size > 46) {
    size -= 2
    ctx.font = `800 ${size}px system-ui, sans-serif`
  }
  let lines = [text]
  if (ctx.measureText(text).width > maxW) {
    const words = text.split(' ')
    const half = Math.ceil(words.length / 2)
    lines = [words.slice(0, half).join(' '), words.slice(half).join(' ')]
  }
  const nameTop = py + ph + 30 + size
  lines.forEach((l, i) => ctx.fillText(l, pad, nameTop + i * (size + 6)))

  // role
  const roleY = nameTop + (lines.length - 1) * (size + 6) + 56
  ctx.fillStyle = chrome(ctx, pad, 0, pad + 320, 0, stops)
  ctx.font = '700 34px system-ui, sans-serif'
  ctx.fillText(role.toUpperCase(), pad, roleY)

  // footer: RTPMN wordmark on the left, year on the right
  ctx.save()
  ctx.globalAlpha = 0.6
  ctx.fillStyle = chrome(ctx, pad, 0, w - pad, 0, stops)
  ctx.fillRect(pad, h - 80, w - pad * 2, 2)
  ctx.restore()
  ctx.fillStyle = '#71717a'
  ctx.font = '500 22px ui-monospace, monospace'
  ctx.textBaseline = 'middle'
  if (logo) {
    drawContain(ctx, logo, pad, h - 66, 200, 52, 'left')
    ctx.textAlign = 'right'
    ctx.fillText(String(new Date().getFullYear()), w - pad, h - 40)
  } else {
    ctx.textAlign = 'left'
    ctx.fillText(`PORTFOLIO · ${new Date().getFullYear()}`, pad, h - 40)
  }
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
}

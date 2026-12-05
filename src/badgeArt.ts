/**
 * Badge artwork drawn on a 2D canvas. Shared by the 3D lanyard (as a texture)
 * and the static badge image used on phones and with reduced motion.
 * No three.js here, so the static badge never pulls in the 3D bundle.
 */
import { useEffect, useState } from 'react'

export const CARD_W = 640
export const CARD_H = 900

export type BadgeArt = {
  name: string
  role: string
  accent: string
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
    el.onload = () => alive && setImg(el)
    el.onerror = () => alive && setImg(null)
    el.src = src
    return () => {
      alive = false
    }
  }, [src])
  return img
}

/** Draws the card face into a CARD_W x CARD_H area starting at the current origin. */
export function drawCardFace(
  ctx: CanvasRenderingContext2D,
  { name, role, accent }: BadgeArt,
  img: HTMLImageElement | null,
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

  // accent bar at the top
  ctx.fillStyle = accent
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
  ctx.fillStyle = accent
  ctx.font = '700 34px system-ui, sans-serif'
  ctx.fillText(role.toUpperCase(), pad, roleY)

  // footer
  ctx.fillStyle = '#3f3f46'
  ctx.fillRect(pad, h - 70, w - pad * 2, 2)
  ctx.fillStyle = '#71717a'
  ctx.font = '500 22px ui-monospace, monospace'
  ctx.fillText(`PORTFOLIO · ${new Date().getFullYear()}`, pad, h - 34)
}

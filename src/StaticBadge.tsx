/**
 * Still image of the badge for phones and reduced motion, and the placeholder
 * while the 3D version loads. Draws strap + clip + card once to a canvas and
 * shows it as an <img>. Does not import three.js.
 */
import { useMemo } from 'react'
import { HStack } from '@astryxdesign/core/Layout'
import {
  CARD_H,
  CARD_W,
  OWNER_LOOK,
  chrome,
  drawCardFace,
  drawMark,
  useImage,
  type BadgeArt,
  type BadgeLook,
} from './badgeArt'

type Props = BadgeArt & {
  photo?: string
  monogram: string
  look?: BadgeLook
  /** Rendered height in CSS pixels; width follows the image's proportions. */
  height: number
}

const W = CARD_W + 80
const STRAP_H = 300
const CLIP_H = 56
const H = STRAP_H + CLIP_H + CARD_H + 60

export function StaticBadge({ name, role, photo, monogram, look = OWNER_LOOK, height }: Props) {
  const img = useImage(photo)
  const logo = useImage(look.logo)
  const mark = useImage(look.mark)
  const stops = look.stops

  const src = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const ctx = c.getContext('2d')!
    const cx = W / 2

    // strap
    const sw = 72
    ctx.fillStyle = chrome(ctx, 0, 0, 0, STRAP_H, stops)
    ctx.fillRect(cx - sw / 2, 0, sw, STRAP_H)
    ctx.fillStyle = '#00000040'
    ctx.fillRect(cx - sw / 2, 0, 6, STRAP_H)
    ctx.fillRect(cx + sw / 2 - 6, 0, 6, STRAP_H)
    // logo mark on the strap
    drawMark(ctx, mark, cx, STRAP_H - 80, 32, monogram)

    // metal clip
    ctx.fillStyle = '#d4d4d8'
    ctx.beginPath()
    ctx.roundRect(cx - 60, STRAP_H - 8, 120, CLIP_H, 10)
    ctx.fill()
    ctx.fillStyle = '#a1a1aa'
    ctx.fillRect(cx - 40, STRAP_H + 18, 80, 6)

    // card with a soft shadow and rounded corners
    const x = (W - CARD_W) / 2
    const y = STRAP_H + CLIP_H - 12
    ctx.save()
    ctx.shadowColor = '#00000066'
    ctx.shadowBlur = 40
    ctx.shadowOffsetY = 16
    ctx.fillStyle = '#18181b'
    ctx.beginPath()
    ctx.roundRect(x, y, CARD_W, CARD_H, 40)
    ctx.fill()
    ctx.restore()
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(x, y, CARD_W, CARD_H, 40)
    ctx.clip()
    ctx.translate(x, y)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    drawCardFace(ctx, { name, role }, img, logo, stops)
    ctx.restore()

    try {
      return c.toDataURL('image/png')
    } catch {
      // A photo that blocks canvas export: show the badge without breaking the page.
      return ''
    }
  }, [name, role, monogram, img, logo, mark, stops])

  return (
    <HStack justify="center" height="100%">
      <img
        src={src}
        alt={`${name} — ${role} badge`}
        height={height}
        width={Math.round((height * W) / H)}
      />
    </HStack>
  )
}

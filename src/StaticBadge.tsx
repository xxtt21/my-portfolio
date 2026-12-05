/**
 * Still image of the badge for phones and reduced motion, and the placeholder
 * while the 3D version loads. Draws strap + clip + card once to a canvas and
 * shows it as an <img>. Does not import three.js.
 */
import { useMemo } from 'react'
import { HStack } from '@astryxdesign/core/Layout'
import { CARD_H, CARD_W, drawCardFace, useImage, type BadgeArt } from './badgeArt'

type Props = BadgeArt & {
  photo?: string
  monogram: string
  /** Rendered height in CSS pixels; width follows the image's proportions. */
  height: number
}

const W = CARD_W + 80
const STRAP_H = 300
const CLIP_H = 56
const H = STRAP_H + CLIP_H + CARD_H + 60

export function StaticBadge({ name, role, accent, photo, monogram, height }: Props) {
  const img = useImage(photo)

  const src = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const ctx = c.getContext('2d')!
    const cx = W / 2

    // strap
    const sw = 72
    ctx.fillStyle = accent
    ctx.fillRect(cx - sw / 2, 0, sw, STRAP_H)
    ctx.fillStyle = '#00000040'
    ctx.fillRect(cx - sw / 2, 0, 6, STRAP_H)
    ctx.fillRect(cx + sw / 2 - 6, 0, 6, STRAP_H)
    // logo mark on the strap
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(cx, STRAP_H - 70, 24, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = accent
    ctx.font = '900 22px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(monogram.toUpperCase(), cx, STRAP_H - 69)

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
    drawCardFace(ctx, { name, role, accent }, img)
    ctx.restore()

    return c.toDataURL('image/png')
  }, [name, role, accent, monogram, img])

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

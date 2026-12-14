/**
 * A page's own theme colour. From one colour picked at /create, this makes the
 * set of shades that replaces the iridescent chrome: pale ones for filled shapes
 * (buttons, badge strap) and deeper ones for gradient text on light pages.
 * Used by the theme (src/themes/rtpmn/accentTheme.ts) and the badge canvas.
 */

/** [position 0–1, CSS colour] */
export type Stop = [number, string]

export type AccentPalette = {
  /** Pale gradient for filled shapes; dark text stays readable on it. */
  fill: Stop[]
  /** Five text-gradient colours: [light page, dark page] each. */
  text: [string, string][]
  /** Soft glow around hovered cards. */
  glow: string
}

/** Ready-made colours offered at /create. */
export const ACCENT_PRESETS: { value: string; label: string }[] = [
  { value: '#8b5cf6', label: 'ม่วง' },
  { value: '#3b82f6', label: 'น้ำเงิน' },
  { value: '#06b6d4', label: 'ฟ้า' },
  { value: '#22c55e', label: 'เขียว' },
  { value: '#eab308', label: 'ทอง' },
  { value: '#f97316', label: 'ส้ม' },
  { value: '#ef4444', label: 'แดง' },
  { value: '#ec4899', label: 'ชมพู' },
]

export const isHexColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)

function hue(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) / 255
  const g = ((n >> 8) & 255) / 255
  const b = (n & 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  if (d === 0) return { h: 0, isGray: true }
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  h = Math.round(h * 60)
  return { h: (h + 360) % 360, isGray: d < 0.08 }
}

const hsl = (h: number, s: number, l: number) => `hsl(${(h + 360) % 360} ${s}% ${l}%)`

/** All the shades for one theme colour; a gray keeps the saturation low. */
export function accentPalette(hex: string): AccentPalette {
  const { h, isGray } = hue(hex)
  const s = (n: number) => (isGray ? Math.round(n / 8) : n)
  return {
    fill: [
      [0, hsl(h, s(25), 96)],
      [0.2, hsl(h - 25, s(80), 86)],
      [0.4, hsl(h, s(90), 78)],
      [0.6, hsl(h + 25, s(85), 84)],
      [0.8, hsl(h, s(60), 90)],
      [1, hsl(h, s(25), 97)],
    ],
    text: [
      [hsl(h, s(12), 26), hsl(h, s(25), 95)],
      [hsl(h - 25, s(70), 38), hsl(h - 25, s(90), 80)],
      [hsl(h, s(80), 34), hsl(h, s(90), 72)],
      [hsl(h + 25, s(70), 38), hsl(h + 25, s(90), 80)],
      [hsl(h + 45, s(80), 32), hsl(h + 45, s(90), 76)],
    ],
    glow: `hsl(${h} ${s(90)}% 75% / 0.55)`,
  }
}

/** The fill as a CSS gradient. */
export const fillGradient = (stops: Stop[]) =>
  `linear-gradient(115deg, ${stops.map(([at, c]) => `${c} ${Math.round(at * 100)}%`).join(', ')})`

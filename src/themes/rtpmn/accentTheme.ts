/**
 * RTPMN with a page's own colour in place of the iridescent chrome.
 * Pages made at /create wrap themselves in this theme when their owner picks a
 * theme colour. It only changes the chrome tokens; everything else is RTPMN.
 */
import { defineTheme } from '@astryxdesign/core/theme'
import { themes } from '../../astryx-themes'
import { accentPalette, fillGradient } from '../../accent'

const cache = new Map<string, ReturnType<typeof defineTheme>>()

export function accentTheme(hex: string) {
  const key = hex.toLowerCase()
  let theme = cache.get(key)
  if (!theme) {
    const p = accentPalette(key)
    theme = defineTheme({
      name: `rtpmn-accent-${key.slice(1)}`,
      extends: themes.rtpmn,
      localTokens: {
        ...Object.fromEntries(p.text.map((pair, i) => [`--astryx-theme-rtpmn-chrome-${i + 1}`, pair])),
        '--astryx-theme-rtpmn-chrome-fill': fillGradient(p.fill),
        '--astryx-theme-rtpmn-chrome-glow': p.glow,
      },
    })
    cache.set(key, theme)
  }
  return theme
}

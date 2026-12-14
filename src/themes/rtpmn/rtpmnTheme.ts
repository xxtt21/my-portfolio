/**
 * RTPMN theme: monochrome (Astryx Neutral's grays, black and white) as the
 * main palette, with iridescent chrome as the second color for highlights.
 *
 * Chrome is used through custom variants only, so everything else stays
 * monochrome:
 *   <Text color="chrome">     gradient text (section labels)
 *   <Button variant="chrome"> chrome-filled button (main call to action)
 *   <Token color="chrome">    chrome-filled tag
 *
 * Hover: buttons and cards turn chrome, text-style links and tabs get chrome
 * text, and the chrome button (already chrome) glows white instead.
 */
import { defineTheme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral'

const v = (n: number) => `var(--astryx-theme-rtpmn-chrome-${n})`

/** Chrome for text: darker, saturated stops on light pages, pale holographic on dark. */
const chromeText = `linear-gradient(110deg, ${v(1)}, ${v(2)}, ${v(3)}, ${v(4)}, ${v(5)}, ${v(1)})`

/** Chrome for filled shapes: always pale polished metal with a rainbow sheen, so dark text reads on it. */
const chromeFillValue =
  'linear-gradient(115deg, #f4f4f5 0%, #d4d4d8 14%, #c7d2fe 28%, #a5f3fc 42%, #fbcfe8 56%, #fde68a 70%, #e4e4e7 84%, #fafafa 100%)'
/**
 * Read through a token, so a page made at /create can swap the chrome for its own
 * colour with a theme that extends this one (src/builder/accentTheme.ts).
 */
const chromeFill = 'var(--astryx-theme-rtpmn-chrome-fill)'
const chromeGlow = 'var(--astryx-theme-rtpmn-chrome-glow)'

/** Chrome as gradient text, for hovers on text-style controls. */
const chromeTextHover = {
  backgroundImage: chromeText,
  backgroundClip: "text",
  color: "transparent",
  // links set their own hover color; text-fill wins over it
  WebkitTextFillColor: "transparent",
}

/** Soft white halo for the chrome button. Light pages get a silver one so it still shows. */
const whiteGlow = "0 0 10px 2px rgb(255 255 255 / 0.8), 0 0 26px 6px rgb(255 255 255 / 0.35)"
const silverGlow = "0 0 10px 2px rgb(161 161 170 / 0.7), 0 0 24px 6px rgb(161 161 170 / 0.3)"

export const rtpmnTheme = defineTheme({
  name: 'rtpmn',
  extends: neutralTheme,
  localTokens: {
    '--astryx-theme-rtpmn-chrome-1': ['#3f3f46', '#f4f4f5'],
    '--astryx-theme-rtpmn-chrome-2': ['#5b4fc4', '#a5b4fc'],
    '--astryx-theme-rtpmn-chrome-3': ['#0e7490', '#67e8f9'],
    '--astryx-theme-rtpmn-chrome-4': ['#be185d', '#f9a8d4'],
    '--astryx-theme-rtpmn-chrome-5': ['#8a5a00', '#fcd34d'],
    '--astryx-theme-rtpmn-chrome-fill': chromeFillValue,
    '--astryx-theme-rtpmn-chrome-glow': 'rgb(165 180 252 / 0.55)',
  },
  components: {
    text: {
      'color:chrome': {
        backgroundImage: chromeText,
        backgroundClip: 'text',
        color: 'transparent',
        // size the gradient to the words, not the whole column
        width: 'fit-content',
      },
    },
    button: {
      base: {
        transition: "background 0.25s, color 0.25s, box-shadow 0.25s",
        ":hover": {
          backgroundImage: chromeFill,
          color: "#18181b",
        },
      },
      // say it once more for destructive, whose own hover color would otherwise tie
      "variant:destructive": {
        ":hover": { backgroundImage: chromeFill, color: "#18181b" },
      },
      'variant:chrome': {
        backgroundImage: chromeFill,
        color: '#18181b',
        borderColor: '#a1a1aa',
        borderWidth: '1px',
        borderStyle: 'solid',
        ":hover": {
          backgroundImage: chromeFill,
          color: "#18181b",
          boxShadow: whiteGlow,
        },
        "@light": {
          ":hover": { boxShadow: silverGlow },
        },
      },
    },
    "clickable-card": {
      base: {
        transition: "box-shadow 0.25s, transform 0.25s",
        ":hover": {
          borderColor: "transparent",
          backgroundImage: `linear-gradient(var(--color-background-card), var(--color-background-card)), ${chromeFill}`,
          backgroundOrigin: "border-box",
          backgroundClip: "padding-box, border-box",
          boxShadow: `0 0 18px -4px ${chromeGlow}`,
        },
      },
    },
    "top-nav-item": {
      base: { ":hover": chromeTextHover },
    },
    tab: {
      base: { ":hover": chromeTextHover },
    },
    link: {
      base: { ":hover": chromeTextHover },
    },
    token: {
      'color:chrome': {
        backgroundImage: chromeFill,
        color: '#18181b',
      },
    },
  },
})

/**
 * RTPMN theme: monochrome (Astryx Neutral's grays, black and white) as the
 * main palette, with iridescent chrome as the second color for highlights.
 *
 * Chrome is used through custom variants only, so everything else stays
 * monochrome:
 *   <Text color="chrome">     gradient text (section labels)
 *   <Button variant="chrome"> chrome-filled button (main call to action)
 *   <Token color="chrome">    chrome-filled tag
 */
import { defineTheme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral'

const v = (n: number) => `var(--astryx-theme-rtpmn-chrome-${n})`

/** Chrome for text: darker, saturated stops on light pages, pale holographic on dark. */
const chromeText = `linear-gradient(110deg, ${v(1)}, ${v(2)}, ${v(3)}, ${v(4)}, ${v(5)}, ${v(1)})`

/** Chrome for filled shapes: always pale polished metal with a rainbow sheen, so dark text reads on it. */
const chromeFill =
  'linear-gradient(115deg, #f4f4f5 0%, #d4d4d8 14%, #c7d2fe 28%, #a5f3fc 42%, #fbcfe8 56%, #fde68a 70%, #e4e4e7 84%, #fafafa 100%)'

export const rtpmnTheme = defineTheme({
  name: 'rtpmn',
  extends: neutralTheme,
  localTokens: {
    '--astryx-theme-rtpmn-chrome-1': ['#3f3f46', '#f4f4f5'],
    '--astryx-theme-rtpmn-chrome-2': ['#5b4fc4', '#a5b4fc'],
    '--astryx-theme-rtpmn-chrome-3': ['#0e7490', '#67e8f9'],
    '--astryx-theme-rtpmn-chrome-4': ['#be185d', '#f9a8d4'],
    '--astryx-theme-rtpmn-chrome-5': ['#8a5a00', '#fcd34d'],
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
      'variant:chrome': {
        backgroundImage: chromeFill,
        color: '#18181b',
        borderColor: '#a1a1aa',
        borderWidth: '1px',
        borderStyle: 'solid',
      },
    },
    token: {
      'color:chrome': {
        backgroundImage: chromeFill,
        color: '#18181b',
      },
    },
  },
})

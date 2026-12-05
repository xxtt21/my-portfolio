import { useEffect, useState } from 'react'
import { Theme } from '@astryxdesign/core/theme'
import { themes, defaultThemeSlug } from './astryx-themes'
import { Portfolio } from './Portfolio'

type Mode = 'light' | 'dark'

const STORAGE_KEY = 'portfolio-color-mode'

function getInitialMode(): Mode {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export default function App() {
  const [mode, setMode] = useState<Mode>(getInitialMode)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, mode)
    document.documentElement.dataset.theme = mode
  }, [mode])

  return (
    <Theme theme={themes[defaultThemeSlug]} mode={mode}>
      <Portfolio
        mode={mode}
        onToggleMode={() => setMode(m => (m === 'light' ? 'dark' : 'light'))}
      />
    </Theme>
  )
}

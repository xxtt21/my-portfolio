import { lazy, Suspense, useEffect, useState } from 'react'
import { Theme } from '@astryxdesign/core/theme'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Center } from '@astryxdesign/core/Center'
import { themes, defaultThemeSlug } from './astryx-themes'
import { Portfolio } from './Portfolio'
import { DEFAULT_SITE } from './siteData'
import { PublicPage } from './builder/PublicPage'

const Editor = lazy(() => import('./builder/Editor'))
const Admin = lazy(() => import('./builder/Admin'))

export type Mode = 'light' | 'dark'

const STORAGE_KEY = 'portfolio-color-mode'

function getInitialMode(): Mode {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const loading = (
  <Center height="100vh">
    <Spinner label="Loading" />
  </Center>
)

export default function App() {
  const [mode, setMode] = useState<Mode>(getInitialMode)
  const toggle = () => setMode(m => (m === 'light' ? 'dark' : 'light'))

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, mode)
    document.documentElement.dataset.theme = mode
  }, [mode])

  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  const userSlug = /^\/u\/([a-z0-9-]+)$/.exec(path)?.[1]

  let page
  if (path === '/create') page = <Editor mode={mode} onToggleMode={toggle} />
  else if (path === '/admin') page = <Admin />
  else if (userSlug) page = <PublicPage slug={userSlug} mode={mode} onToggleMode={toggle} />
  else page = <Portfolio data={DEFAULT_SITE} mode={mode} onToggleMode={toggle} />

  return (
    <Theme theme={themes[defaultThemeSlug]} mode={mode}>
      <Suspense fallback={loading}>{page}</Suspense>
    </Theme>
  )
}

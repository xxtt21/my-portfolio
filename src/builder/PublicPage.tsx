/** A portfolio made at /create, shown at /u/<slug>. */
import { useEffect, useState } from 'react'
import { Center } from '@astryxdesign/core/Center'
import { Spinner } from '@astryxdesign/core/Spinner'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Button } from '@astryxdesign/core/Button'
import { Portfolio } from '../Portfolio'
import type { SiteData } from '../siteData'
import { loadPage } from './api'
import { playIntro } from '../intro'
import { isHexColor } from '../accent'

/** The page's opening screen, once per visit to it in this tab. */
function introOnce(slug: string, data: SiteData) {
  const s = data.style
  const kind = s?.intro
  if (kind !== 'name' && kind !== 'media') return
  if (kind === 'media' && !s?.introMedia) return
  const key = `intro-seen:${slug}`
  try {
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
  } catch {
    // storage blocked: show it anyway
  }
  playIntro({
    kind,
    name: data.profile.name,
    logo: data.logo,
    media: s?.introMedia,
    mediaType: s?.introMediaType,
    accent: isHexColor(s?.accent) ? s.accent : undefined,
  })
}

type Props = { slug: string; mode: 'light' | 'dark'; onToggleMode: () => void }

export function PublicPage({ slug, mode, onToggleMode }: Props) {
  const [data, setData] = useState<SiteData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    // Right after publishing, storage can take a few seconds to show the page: retry a little.
    const load = async () => {
      for (let attempt = 0; ; attempt++) {
        try {
          return await loadPage(slug)
        } catch (err) {
          if (attempt >= 3) throw err
          await new Promise(r => setTimeout(r, 1500))
        }
      }
    }
    load()
      .then(res => {
        if (!alive) return
        introOnce(slug, res.data)
        setData(res.data)
        document.title = `${res.data.profile.name || slug} — Portfolio`
      })
      .catch(err => alive && setError(err.message))
    return () => {
      alive = false
    }
  }, [slug])

  if (error) {
    return (
      <Center height="100vh">
        <EmptyState
          title="ไม่พบพอร์ตนี้"
          description="ลิงก์อาจพิมพ์ผิด หรือเจ้าของยังไม่ได้เผยแพร่"
          actions={<Button label="สร้างพอร์ตของคุณเอง" variant="chrome" href="/create" />}
        />
      </Center>
    )
  }
  if (!data) {
    return (
      <Center height="100vh">
        <Spinner label="กำลังโหลด" />
      </Center>
    )
  }
  return <Portfolio data={data} mode={mode} onToggleMode={onToggleMode} isMadeWithBuilder />
}

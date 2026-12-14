/** A portfolio made at /create, shown at /u/<slug>. */
import { useEffect, useState } from 'react'
import { Center } from '@astryxdesign/core/Center'
import { Spinner } from '@astryxdesign/core/Spinner'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Button } from '@astryxdesign/core/Button'
import { Portfolio } from '../Portfolio'
import type { SiteData } from '../siteData'
import { loadPage } from './api'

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

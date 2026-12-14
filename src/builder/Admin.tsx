/**
 * /admin — for the site owner: see every portfolio made in the Beta, how much
 * storage is used, and delete pages that break the rules.
 * Asks for ADMIN_KEY (set in Vercel's environment variables); it is kept only in this tab.
 */
import { useState } from 'react'
import { Layout, LayoutContent, VStack, HStack } from '@astryxdesign/core/Layout'
import { Heading, Text } from '@astryxdesign/core/Text'
import { Button } from '@astryxdesign/core/Button'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Card } from '@astryxdesign/core/Card'
import { Banner } from '@astryxdesign/core/Banner'
import { Link } from '@astryxdesign/core/Link'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { adminDelete, adminList, type AdminPage } from './api'

const KEY = 'rtpmn-admin-key'
const FREE_BYTES = 1024 ** 3 // Vercel Blob free plan: 1 GB

export default function Admin() {
  const [key, setKey] = useState(() => sessionStorage.getItem(KEY) ?? '')
  const [rows, setRows] = useState<AdminPage[] | null>(null)
  const [info, setInfo] = useState<{ maxSites: number; bytes: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setLoading] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await adminList(key)
      sessionStorage.setItem(KEY, key)
      setRows(res.pages.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')))
      setInfo({ maxSites: res.maxSites, bytes: res.bytes })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const remove = async (slug: string) => {
    if (!window.confirm(`ลบพอร์ต ${slug} และรูปทั้งหมดของพอร์ตนี้? กู้คืนไม่ได้`)) return
    try {
      await adminDelete(key, slug)
      await load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <Layout height="fill" contentWidth={900}>
      <LayoutContent padding={6}>
        <VStack gap={6}>
          <Heading level={1}>ผู้ดูแล Beta</Heading>
          {error && <Banner status="error" title="ผิดพลาด" description={error} />}
          <HStack gap={2} vAlign="end">
            <TextInput label="รหัสผู้ดูแล (ADMIN_KEY)" type="password" value={key} onChange={setKey} width={320} />
            <Button label="โหลดรายการ" variant="primary" onClick={load} isLoading={isLoading} isDisabled={!key} />
          </HStack>
          {info && rows && (
            <Card padding={4}>
              <VStack gap={3}>
                <Text>
                  พอร์ต {rows.length}/{info.maxSites} · พื้นที่ {(info.bytes / 1024 ** 2).toFixed(1)} MB จาก 1 GB
                </Text>
                <ProgressBar label="พื้นที่ที่ใช้" value={Math.min(100, (info.bytes / FREE_BYTES) * 100)} />
              </VStack>
            </Card>
          )}
          {rows?.map(r => (
            <Card key={r.slug} padding={4}>
              <HStack justify="between" vAlign="center" gap={3} wrap="wrap">
                <VStack gap={1}>
                  <Link href={`/u/${r.slug}`} target="_blank">
                    /u/{r.slug}
                  </Link>
                  <Text type="supporting" color="secondary">
                    {r.name || '(ยังไม่ได้เผยแพร่)'} · ผลงาน {r.works} ชิ้น · แก้ล่าสุด{' '}
                    {r.updatedAt ? new Date(r.updatedAt).toLocaleString('th-TH') : '-'}
                  </Text>
                </VStack>
                <Button label="ลบ" variant="secondary" onClick={() => remove(r.slug)} />
              </HStack>
            </Card>
          ))}
        </VStack>
      </LayoutContent>
    </Layout>
  )
}

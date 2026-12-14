/**
 * /create — make your own portfolio page.
 * Left: a form (profile, photo, about, skills, works). Right: the real page, updating live.
 * The draft stays in this browser until "เผยแพร่" uploads it and gives a link at /u/<slug>,
 * plus a private edit link (/create#edit=<slug>.<token>) to change it later from any device.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Layout, LayoutContent, LayoutHeader, LayoutPanel, VStack, HStack } from '@astryxdesign/core/Layout'
import { Text, Heading } from '@astryxdesign/core/Text'
import { Button } from '@astryxdesign/core/Button'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Icon } from '@astryxdesign/core/Icon'
import { Card } from '@astryxdesign/core/Card'
import { TextInput } from '@astryxdesign/core/TextInput'
import { TextArea } from '@astryxdesign/core/TextArea'
import { FileInput } from '@astryxdesign/core/FileInput'
import { Thumbnail } from '@astryxdesign/core/Thumbnail'
import { Selector } from '@astryxdesign/core/Selector'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Banner } from '@astryxdesign/core/Banner'
import { Divider } from '@astryxdesign/core/Divider'
import { Link } from '@astryxdesign/core/Link'
import { Token } from '@astryxdesign/core/Token'
import { Center } from '@astryxdesign/core/Center'
import { Spinner } from '@astryxdesign/core/Spinner'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ArrowTopRightOnSquareIcon,
  ClipboardDocumentIcon,
  TrashIcon,
} from '@heroicons/react/24/outline'
import { Portfolio } from '../Portfolio'
import {
  CATEGORY_LABELS,
  MAX_IMAGES_PER_WORK,
  MAX_WORKS,
  emptySite,
  type CategoryId,
  type SiteData,
  type Work,
} from '../siteData'
import {
  getImage,
  imageRefs,
  isLocal,
  loadDraft,
  mapImages,
  pruneImages,
  putImage,
  saveDraft,
  type Draft,
} from './draft'
import { shrinkImage, titleFromFileName } from './images'
import { ApiError, claimSlug, loadPage, savePage, uploadImage } from './api'

type Props = { mode: 'light' | 'dark'; onToggleMode: () => void }

const NARROW_QUERY = '(max-width: 899px)'

function useIsNarrow() {
  return useSyncExternalStore(
    onChange => {
      const mql = window.matchMedia(NARROW_QUERY)
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    },
    () => window.matchMedia(NARROW_QUERY).matches,
  )
}

const CATEGORY_OPTIONS = (Object.keys(CATEGORY_LABELS) as CategoryId[]).map(id => ({
  value: id,
  label: CATEGORY_LABELS[id],
}))

const splitList = (s: string) =>
  s
    .split(',')
    .map(t => t.trim())
    .filter(Boolean)

const newId = () => Math.random().toString(36).slice(2, 10)

const toSlug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)

// ─── Object URLs for images that only exist in this browser ─────────────────

function useLocalUrls(data: SiteData | undefined) {
  const [urls, setUrls] = useState<Record<string, string>>({})
  const refs = useMemo(() => (data ? imageRefs(data).filter(isLocal) : []), [data])
  useEffect(() => {
    const missing = refs.filter(r => !urls[r])
    if (missing.length === 0) return
    let alive = true
    Promise.all(missing.map(async r => [r, await getImage(r)] as const)).then(found => {
      if (!alive) return
      setUrls(prev => {
        const next = { ...prev }
        for (const [r, blob] of found) if (blob) next[r] = URL.createObjectURL(blob)
        return next
      })
    })
    return () => {
      alive = false
    }
  }, [refs, urls])
  return urls
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function Editor({ mode, onToggleMode }: Props) {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const isNarrow = useIsNarrow()
  const [view, setView] = useState<'edit' | 'preview'>('edit')

  // Load: an edit link in the address wins; otherwise the draft saved in this browser.
  useEffect(() => {
    document.title = 'สร้างพอร์ตของคุณ — RTPMN Portfolio (Beta)'
    const m = /^#edit=([a-z0-9-]+)\.([A-Za-z0-9_-]+)$/.exec(window.location.hash)
    const start = async () => {
      if (m) {
        const [, slug, token] = m
        const page = await loadPage(slug).catch(() => null)
        history.replaceState(null, '', '/create')
        if (!page) {
          setLoadError('เปิดลิงก์แก้ไขไม่ได้ พอร์ตนี้อาจถูกลบไปแล้ว')
          return { data: emptySite() }
        }
        return { data: page.data, slug, token, publishedAt: page.updatedAt }
      }
      return (await loadDraft().catch(() => undefined)) ?? { data: emptySite() }
    }
    start().then(setDraft)
  }, [])

  // Save every change to this browser, shortly after typing stops.
  useEffect(() => {
    if (!draft) return
    const t = setTimeout(() => saveDraft(draft).catch(() => {}), 400)
    return () => clearTimeout(t)
  }, [draft])

  const update = useCallback((fn: (d: SiteData) => SiteData) => {
    setDraft(prev => (prev ? { ...prev, data: fn(prev.data), isDirty: true } : prev))
  }, [])

  const urls = useLocalUrls(draft?.data)
  const preview = useMemo(() => {
    if (!draft) return null
    const shown = mapImages(draft.data, src => (isLocal(src) ? (urls[src] ?? '') : src))
    return {
      ...shown,
      works: shown.works.map(w => ({ ...w, images: w.images.filter(i => i.src) })),
    }
  }, [draft, urls])

  if (!draft || !preview) {
    return (
      <Center height="100vh">
        <Spinner label="กำลังโหลด" />
      </Center>
    )
  }

  const form = (
    <EditorForm
      draft={draft}
      setDraft={setDraft}
      update={update}
      urls={urls}
      loadError={loadError}
    />
  )
  const page = (
    <Portfolio data={preview} mode={mode} onToggleMode={onToggleMode} isPreview isMadeWithBuilder />
  )

  return (
    <Layout
      height="fill"
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="center" justify="between" paddingInline={4} paddingBlock={2} wrap="wrap">
            <HStack gap={2} vAlign="center">
              <img src="/logo-mark.webp" alt="" height={28} width={28} />
              <Text weight="semibold">สร้างพอร์ตของคุณ</Text>
              <Token label="Beta" size="sm" color="chrome" />
            </HStack>
            {isNarrow && (
              <SegmentedControl label="มุมมอง" value={view} onChange={v => setView(v as 'edit' | 'preview')} size="sm">
                <SegmentedControlItem value="edit" label="แก้ไข" />
                <SegmentedControlItem value="preview" label="ดูตัวอย่าง" />
              </SegmentedControl>
            )}
          </HStack>
        </LayoutHeader>
      }
      start={
        isNarrow ? undefined : (
          <LayoutPanel width={440} hasDivider label="แก้ไขพอร์ต" padding={5}>
            {form}
          </LayoutPanel>
        )
      }
      content={
        <LayoutContent padding={0}>
          {isNarrow && view === 'edit' ? <VStack padding={4}>{form}</VStack> : page}
        </LayoutContent>
      }
    />
  )
}

// ─── Form ───────────────────────────────────────────────────────────────────

type FormProps = {
  draft: Draft
  setDraft: React.Dispatch<React.SetStateAction<Draft | null>>
  update: (fn: (d: SiteData) => SiteData) => void
  urls: Record<string, string>
  loadError: string | null
}

function EditorForm({ draft, setDraft, update, urls, loadError }: FormProps) {
  const { data } = draft
  const src = (ref?: string) => (ref && isLocal(ref) ? urls[ref] : ref)
  const setProfile = (patch: Partial<SiteData['profile']>) =>
    update(d => ({ ...d, profile: { ...d.profile, ...patch } }))
  const setBadge = (patch: Partial<SiteData['badge']>) => update(d => ({ ...d, badge: { ...d.badge, ...patch } }))

  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(loadError)

  const addPhoto = async (file: File | File[] | null) => {
    const f = Array.isArray(file) ? file[0] : file
    if (!f) return
    setBusy('กำลังย่อรูป…')
    try {
      const { blob } = await shrinkImage(f, 800, 0.85)
      setBadge({ photo: await putImage(blob) })
    } catch {
      setError('อ่านรูปนี้ไม่ได้ ลองใช้ไฟล์ JPG หรือ PNG')
    } finally {
      setBusy(null)
    }
  }

  const addWorks = async (files: File | File[] | null) => {
    const list = (Array.isArray(files) ? files : files ? [files] : []).slice(0, MAX_WORKS - data.works.length)
    if (list.length === 0) return
    const added: Work[] = []
    for (const [i, f] of list.entries()) {
      setBusy(`กำลังย่อรูป ${i + 1}/${list.length}…`)
      try {
        const { blob } = await shrinkImage(f)
        const title = titleFromFileName(f.name)
        added.push({
          id: newId(),
          title,
          description: '',
          category: 'other',
          tags: [],
          images: [{ src: await putImage(blob), alt: title }],
        })
      } catch {
        setError(`อ่านไฟล์ ${f.name} ไม่ได้`)
      }
    }
    update(d => ({ ...d, works: [...d.works, ...added] }))
    setBusy(null)
  }

  const setWork = (id: string, patch: Partial<Work>) =>
    update(d => ({ ...d, works: d.works.map(w => (w.id === id ? { ...w, ...patch } : w)) }))

  const moveWork = (id: string, by: number) =>
    update(d => {
      const i = d.works.findIndex(w => w.id === id)
      const j = i + by
      if (i < 0 || j < 0 || j >= d.works.length) return d
      const works = [...d.works]
      ;[works[i], works[j]] = [works[j], works[i]]
      return { ...d, works }
    })

  const addImagesToWork = async (work: Work, files: File | File[] | null) => {
    const list = (Array.isArray(files) ? files : files ? [files] : []).slice(
      0,
      MAX_IMAGES_PER_WORK - work.images.length,
    )
    const imgs: Work['images'] = []
    for (const [i, f] of list.entries()) {
      setBusy(`กำลังย่อรูป ${i + 1}/${list.length}…`)
      try {
        const { blob } = await shrinkImage(f)
        imgs.push({ src: await putImage(blob), alt: work.title })
      } catch {
        setError(`อ่านไฟล์ ${f.name} ไม่ได้`)
      }
    }
    update(d => ({
      ...d,
      works: d.works.map(w => (w.id === work.id ? { ...w, images: [...w.images, ...imgs] } : w)),
    }))
    setBusy(null)
  }

  const isPublished = Boolean(draft.token && draft.publishedAt)

  return (
    <VStack gap={6}>
      {error && (
        <Banner status="error" title="มีปัญหา" description={error} isDismissable onDismiss={() => setError(null)} />
      )}

      <VStack gap={1}>
        <Heading level={2}>{isPublished ? 'แก้ไขพอร์ตของคุณ' : 'สร้างพอร์ตของคุณใน 3 ขั้น'}</Heading>
        <Text color="secondary">
          1. กรอกข้อมูล 2. ลากรูปผลงานมาวาง 3. กดเผยแพร่ แล้วได้ลิงก์ส่งให้ลูกค้าได้เลย ทุกอย่างบันทึกในเครื่องนี้อัตโนมัติ
        </Text>
      </VStack>

      {/* 1. About you */}
      <Card padding={4}>
        <VStack gap={4}>
          <Heading level={3}>ข้อมูลของคุณ</Heading>
          <TextInput
            label="ชื่อ-นามสกุล (ภาษาอังกฤษ)"
            value={data.profile.name}
            onChange={name => setProfile({ name })}
            placeholder="Somchai Jaidee"
          />
          <TextInput
            label="ชื่อเล่น หรือชื่อแบรนด์"
            value={data.profile.handle}
            onChange={handle => setProfile({ handle })}
            placeholder="somchai.design"
            isOptional
          />
          <TextArea
            label="แนะนำตัวสั้นๆ"
            value={data.profile.tagline}
            onChange={tagline => setProfile({ tagline })}
            rows={3}
            placeholder="Graphic designer who loves bold colours and clean layouts."
          />
          <TextInput
            label="อยู่ที่ไหน"
            value={data.profile.location}
            onChange={location => setProfile({ location })}
            placeholder="Bangkok, Thailand"
            isOptional
          />
          <TextInput
            label="อีเมลสำหรับรับงาน"
            type="email"
            value={data.profile.email}
            onChange={email => setProfile({ email })}
            description="ลูกค้ากดส่งข้อความในเว็บ แล้วจะเปิดแอปอีเมลส่งมาที่อีเมลนี้"
          />
          <TextInput
            label="ลิงก์ CV (Google Drive ฯลฯ)"
            value={data.profile.cvUrl ?? ''}
            onChange={cvUrl => setProfile({ cvUrl: cvUrl.trim() || undefined })}
            placeholder="https://drive.google.com/…"
            description="ตั้งค่าแชร์เป็น 'ทุกคนที่มีลิงก์' ก่อน ปุ่ม Download CV จะขึ้นเมื่อใส่ลิงก์"
            isOptional
          />
        </VStack>
      </Card>

      {/* 2. Badge */}
      <Card padding={4}>
        <VStack gap={4}>
          <Heading level={3}>บัตรห้อยคอ 3D</Heading>
          {data.badge.photo && src(data.badge.photo) ? (
            <HStack gap={3} vAlign="center">
              <Thumbnail
                src={src(data.badge.photo)}
                alt="รูปโปรไฟล์"
                label="รูปโปรไฟล์"
                showRemoveOn="always"
                onRemove={() => setBadge({ photo: undefined })}
              />
              <Text type="supporting" color="secondary">
                รูปนี้จะอยู่บนบัตร ลากเล่นได้ในตัวอย่างทางขวา
              </Text>
            </HStack>
          ) : (
            <FileInput
              label="รูปโปรไฟล์"
              mode="dropzone"
              accept="image/*"
              value={null}
              onChange={addPhoto}
              placeholder="ลากรูปหน้าตรงมาวาง หรือกดเลือก"
            />
          )}
          <TextInput
            label="ชื่อบนบัตร"
            value={data.badge.name}
            onChange={name => setBadge({ name })}
            placeholder={(data.profile.name || 'SOMCHAI JAIDEE').toUpperCase()}
            description="เว้นว่างได้ จะใช้ชื่อ-นามสกุลแทน"
            isOptional
          />
          <TextInput
            label="ตำแหน่งบนบัตร"
            value={data.badge.role}
            onChange={role => setBadge({ role })}
            placeholder="DESIGNER"
          />
        </VStack>
      </Card>

      {/* 3. About + skills */}
      <Card padding={4}>
        <VStack gap={4}>
          <Heading level={3}>เกี่ยวกับฉันและทักษะ</Heading>
          <TextArea
            label="เกี่ยวกับฉัน"
            value={data.about.join('\n\n')}
            onChange={text => update(d => ({ ...d, about: text.split(/\n\s*\n/) }))}
            rows={5}
            description="เว้นบรรทัดว่างเพื่อขึ้นย่อหน้าใหม่"
            isOptional
          />
          {data.skills.map((g, i) => (
            <HStack key={i} gap={2} vAlign="end">
              <TextInput
                label="หมวด"
                value={g.group}
                onChange={group =>
                  update(d => ({ ...d, skills: d.skills.map((s, j) => (j === i ? { ...s, group } : s)) }))
                }
                width={120}
              />
              <TextInput
                label="โปรแกรม/ทักษะ (คั่นด้วย ,)"
                value={g.items.join(', ')}
                onChange={text =>
                  update(d => ({
                    ...d,
                    skills: d.skills.map((s, j) => (j === i ? { ...s, items: splitList(text) } : s)),
                  }))
                }
                placeholder="Photoshop, Illustrator"
                width="100%"
              />
              <IconButton
                label="ลบหมวดนี้"
                variant="ghost"
                icon={<Icon icon={TrashIcon} />}
                onClick={() => update(d => ({ ...d, skills: d.skills.filter((_, j) => j !== i) }))}
              />
            </HStack>
          ))}
          {data.skills.length < 4 && (
            <Button
              label="เพิ่มหมวดทักษะ"
              variant="secondary"
              size="sm"
              onClick={() => update(d => ({ ...d, skills: [...d.skills, { group: '', items: [] }] }))}
            />
          )}
        </VStack>
      </Card>

      {/* 4. Works */}
      <Card padding={4}>
        <VStack gap={4}>
          <HStack justify="between" vAlign="center">
            <Heading level={3}>ผลงาน</Heading>
            <Text type="supporting" color="secondary">
              {data.works.length}/{MAX_WORKS}
            </Text>
          </HStack>
          {data.works.length < MAX_WORKS && (
            <FileInput
              label="เพิ่มผลงาน"
              mode="dropzone"
              accept="image/*"
              isMultiple
              maxFiles={MAX_WORKS - data.works.length}
              value={null}
              onChange={addWorks}
              placeholder="ลากรูปผลงานมาวางได้หลายรูปพร้อมกัน (1 รูป = 1 ผลงาน)"
              isLoading={busy !== null}
            />
          )}
          {busy && (
            <Text type="supporting" color="secondary">
              {busy}
            </Text>
          )}
          {data.works.map((work, i) => (
            <Card key={work.id} padding={3} variant="muted">
              <VStack gap={3}>
                <HStack gap={2} wrap="wrap">
                  {work.images.map((img, k) => (
                    <Thumbnail
                      key={img.src}
                      src={src(img.src)}
                      alt={img.alt}
                      label={`รูปที่ ${k + 1}`}
                      isLoading={!src(img.src)}
                      showRemoveOn="always"
                      onRemove={() =>
                        work.images.length === 1
                          ? update(d => ({ ...d, works: d.works.filter(w => w.id !== work.id) }))
                          : setWork(work.id, { images: work.images.filter((_, j) => j !== k) })
                      }
                    />
                  ))}
                </HStack>
                {work.images.length < MAX_IMAGES_PER_WORK && (
                  <FileInput
                    label="เพิ่มรูปในผลงานนี้"
                    accept="image/*"
                    isMultiple
                    maxFiles={MAX_IMAGES_PER_WORK - work.images.length}
                    value={null}
                    onChange={files => addImagesToWork(work, files)}
                    placeholder={`เพิ่มมุมอื่น (สูงสุด ${MAX_IMAGES_PER_WORK} รูป)`}
                    isLabelHidden
                  />
                )}
                <TextInput label="ชื่อผลงาน" value={work.title} onChange={title => setWork(work.id, { title })} />
                <TextArea
                  label="คำอธิบาย"
                  value={work.description}
                  onChange={description => setWork(work.id, { description })}
                  rows={2}
                  isOptional
                />
                <Selector
                  label="หมวด"
                  options={CATEGORY_OPTIONS}
                  value={work.category}
                  onChange={v => v && setWork(work.id, { category: v as CategoryId })}
                />
                <TextInput
                  label="แท็ก (คั่นด้วย ,)"
                  value={work.tags.join(', ')}
                  onChange={t => setWork(work.id, { tags: splitList(t) })}
                  placeholder="Logo, Poster"
                  isOptional
                />
                <HStack justify="between" vAlign="center" wrap="wrap" gap={2}>
                  <SegmentedControl
                    label="การแสดงรูปบนการ์ด"
                    value={work.fit ?? 'cover'}
                    onChange={fit => setWork(work.id, { fit: fit as 'cover' | 'contain' })}
                    size="sm">
                    <SegmentedControlItem value="cover" label="เต็มกรอบ" />
                    <SegmentedControlItem value="contain" label="เห็นทั้งภาพ" />
                  </SegmentedControl>
                  <HStack gap={1}>
                    <IconButton
                      label="เลื่อนขึ้น"
                      variant="ghost"
                      size="sm"
                      icon={<Icon icon={ArrowUpIcon} />}
                      isDisabled={i === 0}
                      onClick={() => moveWork(work.id, -1)}
                    />
                    <IconButton
                      label="เลื่อนลง"
                      variant="ghost"
                      size="sm"
                      icon={<Icon icon={ArrowDownIcon} />}
                      isDisabled={i === data.works.length - 1}
                      onClick={() => moveWork(work.id, 1)}
                    />
                    <IconButton
                      label="ลบผลงานนี้"
                      variant="ghost"
                      size="sm"
                      icon={<Icon icon={TrashIcon} />}
                      onClick={() => update(d => ({ ...d, works: d.works.filter(w => w.id !== work.id) }))}
                    />
                  </HStack>
                </HStack>
              </VStack>
            </Card>
          ))}
        </VStack>
      </Card>

      {/* 5. Publish */}
      <PublishCard draft={draft} setDraft={setDraft} setError={setError} />

      <Divider />
      <HStack justify="between" vAlign="center" wrap="wrap" gap={2}>
        <Text type="supporting" color="secondary">
          Beta ฟรี จำนวนพอร์ตจำกัด
        </Text>
        <Button
          label="เริ่มใหม่ทั้งหมด"
          variant="ghost"
          size="sm"
          onClick={() => {
            if (!window.confirm('ล้างข้อมูลในเครื่องนี้ทั้งหมด? (พอร์ตที่เผยแพร่แล้วจะยังอยู่ แก้ได้ด้วยลิงก์แก้ไข)')) return
            setDraft({ data: emptySite() })
            pruneImages(new Set())
          }}
        />
      </HStack>
    </VStack>
  )
}

// ─── Publish ────────────────────────────────────────────────────────────────

function PublishCard({
  draft,
  setDraft,
  setError,
}: {
  draft: Draft
  setDraft: React.Dispatch<React.SetStateAction<Draft | null>>
  setError: (e: string | null) => void
}) {
  const [slug, setSlug] = useState(draft.slug ?? '')
  const [progress, setProgress] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  // publish() runs across several awaits; it reads the newest draft from here.
  const latest = useRef(draft)
  useLayoutEffect(() => {
    latest.current = draft
  }, [draft])

  const suggested = toSlug(draft.data.profile.handle || draft.data.profile.name)
  const slugValue = draft.slug ?? slug
  const { data } = draft
  const missing = [
    !data.profile.name.trim() && 'ชื่อ-นามสกุล',
    !data.profile.email.trim() && 'อีเมล',
    data.works.length === 0 && 'ผลงานอย่างน้อย 1 ชิ้น',
  ].filter(Boolean) as string[]

  const publish = async () => {
    setError(null)
    try {
      let { slug: s, token } = latest.current
      if (!s || !token) {
        setProgress('กำลังจองชื่อลิงก์…')
        const claimed = await claimSlug(toSlug(slug || suggested))
        s = claimed.slug
        token = claimed.token
        // Keep the token right away, so a failed upload can be retried with the same link.
        const keep = { ...latest.current, slug: s, token }
        setDraft(keep)
        await saveDraft(keep)
      }
      const locals = [...new Set(imageRefs(latest.current.data).filter(isLocal))]
      const uploaded: Record<string, string> = {}
      for (const [i, ref] of locals.entries()) {
        setProgress(`กำลังอัปโหลดรูป ${i + 1}/${locals.length}…`)
        const blob = await getImage(ref)
        if (blob) uploaded[ref] = (await uploadImage(s, token, blob)).url
      }
      setProgress('กำลังบันทึก…')
      const remote = mapImages(latest.current.data, src => uploaded[src] ?? src)
      await savePage(s, token, remote)
      const done: Draft = {
        ...latest.current,
        data: remote,
        slug: s,
        token,
        publishedAt: new Date().toISOString(),
        isDirty: false,
      }
      setDraft(done)
      await saveDraft(done)
      pruneImages(new Set(imageRefs(remote)))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'เผยแพร่ไม่สำเร็จ ลองใหม่อีกครั้ง')
    } finally {
      setProgress(null)
    }
  }

  const copy = async (text: string, what: string) => {
    await navigator.clipboard.writeText(text).catch(() => {})
    setCopied(what)
    setTimeout(() => setCopied(null), 1500)
  }

  const origin = window.location.origin
  const pageUrl = draft.slug ? `${origin}/u/${draft.slug}` : ''
  const editUrl = draft.slug && draft.token ? `${origin}/create#edit=${draft.slug}.${draft.token}` : ''
  const hasUnpublished = !draft.publishedAt || draft.isDirty || imageRefs(draft.data).some(isLocal)

  return (
    <Card padding={4}>
      <VStack gap={4}>
        <Heading level={3}>เผยแพร่</Heading>
        {!draft.slug && (
          <TextInput
            label="ชื่อลิงก์ของคุณ"
            value={slug}
            onChange={v => setSlug(toSlug(v))}
            placeholder={suggested || 'somchai'}
            description={`ลิงก์จะเป็น ${origin.replace(/^https?:\/\//, '')}/u/${slugValue || suggested || 'ชื่อของคุณ'}`}
          />
        )}
        {missing.length > 0 && (
          <Text type="supporting" color="secondary">
            ยังขาด: {missing.join(', ')}
          </Text>
        )}
        <Button
          label={draft.publishedAt ? 'อัปเดตเว็บ' : 'เผยแพร่'}
          variant="primary"
          size="lg"
          onClick={publish}
          isLoading={progress !== null}
          isDisabled={missing.length > 0 || (!draft.slug && !(slug || suggested)) || !hasUnpublished}
        />
        {progress && (
          <Text type="supporting" color="secondary">
            {progress}
          </Text>
        )}

        {draft.publishedAt && pageUrl && (
          <VStack gap={3}>
            <Banner status="success" title="เว็บของคุณออนไลน์แล้ว" description="ส่งลิงก์นี้ให้ลูกค้าหรือใส่ในโปรไฟล์ได้เลย" />
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Link href={pageUrl} target="_blank">
                {pageUrl.replace(/^https?:\/\//, '')}
              </Link>
              <IconButton
                label={copied === 'page' ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}
                tooltip={copied === 'page' ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}
                variant="ghost"
                size="sm"
                icon={<Icon icon={ClipboardDocumentIcon} />}
                onClick={() => copy(pageUrl, 'page')}
              />
              <IconButton
                label="เปิดในแท็บใหม่"
                variant="ghost"
                size="sm"
                icon={<Icon icon={ArrowTopRightOnSquareIcon} />}
                href={pageUrl}
                target="_blank"
              />
            </HStack>
            <Banner
              status="warning"
              title="เก็บลิงก์แก้ไขไว้ให้ดี"
              description="ใช้ลิงก์นี้กลับมาแก้พอร์ตจากเครื่องไหนก็ได้ อย่าส่งให้คนอื่น ถ้าหายจะแก้ไม่ได้อีก"
            />
            <Button
              label={copied === 'edit' ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์แก้ไข (ส่วนตัว)'}
              variant="secondary"
              icon={<Icon icon={ClipboardDocumentIcon} />}
              onClick={() => copy(editUrl, 'edit')}
            />
          </VStack>
        )}
      </VStack>
    </Card>
  )
}

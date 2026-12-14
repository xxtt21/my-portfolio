/**
 * The /api routes behind /create. Plain Request → Response, so the same code runs
 * as Vercel Functions (api/*.ts) and inside the Vite dev server (vite.config.ts).
 *
 * Files in the store:
 *   pages/<slug>.json      one per portfolio: { slug, editHash, createdAt, updatedAt, data }
 *   img/<slug>/<hash>.webp its images (and an opening video), named by content so unchanged ones are never re-uploaded
 *
 * Beta limits keep the free Blob plan safe: MAX_SITES portfolios, small images, few files each.
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import type { Store } from './store.ts'

const MAX_SITES = Number(process.env.BETA_MAX_SITES ?? 50)
const MAX_IMAGE_BYTES = 1_500_000
/** One short opening video per page; Vercel Functions take at most 4.5 MB per request. */
const MAX_VIDEO_BYTES = 4_000_000
const MAX_IMAGES_PER_SITE = 60
const MAX_DATA_BYTES = 100_000
const MAX_WORKS = 20
const MAX_CATEGORIES = 8
const DEFAULT_CATEGORY_IDS = ['branding', 'posters', 'apparel', '3d', 'video', 'other']

const RESERVED = new Set(['create', 'admin', 'api', 'u', 'www', 'rtpmn', 'local-blob', 'new', 'edit'])
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/

type PageRecord = {
  slug: string
  editHash: string
  createdAt: string
  updatedAt: string
  data: unknown
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  })

const fail = (status: number, error: string, message: string) => json({ error, message }, status)

const sha256 = (s: string | Buffer) => createHash('sha256').update(s).digest('hex')

function sameHash(a: string, b: string) {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

const pageKey = (slug: string) => `pages/${slug}.json`
const imgPrefix = (slug: string) => `img/${slug}/`

async function readPage(store: Store, slug: string): Promise<PageRecord | null> {
  const text = await store.getText(pageKey(slug))
  return text ? (JSON.parse(text) as PageRecord) : null
}

const writePage = (store: Store, page: PageRecord) =>
  store.put(pageKey(page.slug), JSON.stringify(page), 'application/json', 60)

/** Loads the page and checks the edit token from the x-edit-token header. */
async function authorise(store: Store, req: Request, slug: string) {
  const token = req.headers.get('x-edit-token') ?? ''
  const page = await readPage(store, slug)
  if (!page) return { error: fail(404, 'not_found', 'ไม่พบพอร์ตนี้') }
  if (!token || !sameHash(sha256(token), page.editHash)) {
    return { error: fail(403, 'bad_token', 'ลิงก์แก้ไขไม่ถูกต้อง') }
  }
  return { page }
}

// ─── Checking what people send ──────────────────────────────────────────────

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')

/** Keeps only known fields, trims lengths, and drops image URLs that are not this page's own. */
function cleanData(raw: unknown, isOwnImage: (url: string) => boolean) {
  const d = (raw ?? {}) as Record<string, any>
  const img = (v: unknown) => {
    const url = str(v, 400)
    return url && isOwnImage(url) ? url : undefined
  }
  const link = (v: unknown) => {
    const url = str(v, 400).trim()
    return /^https:\/\/\S+$/.test(url) ? url : undefined
  }
  const categories = Array.isArray(d.categories)
    ? d.categories
        .slice(0, MAX_CATEGORIES)
        .map((c: any) => ({ id: str(c?.id, 24), label: str(c?.label, 30) }))
        .filter((c: { id: string }) => /^[a-z0-9-]+$/.test(c.id))
    : undefined
  const categoryIds = categories ? categories.map((c: { id: string }) => c.id) : DEFAULT_CATEGORY_IDS
  const st = (d.style ?? {}) as Record<string, unknown>
  const pick = <T extends string>(v: unknown, options: T[]) => (options.includes(v as T) ? (v as T) : undefined)
  const style = {
    accent: typeof st.accent === 'string' && /^#[0-9a-f]{6}$/i.test(st.accent) ? st.accent : undefined,
    background: pick(st.background, ['glow', 'plain', 'image']),
    backgroundImage: img(st.backgroundImage),
    intro: pick(st.intro, ['none', 'name', 'media']),
    introMedia: img(st.introMedia),
    introMediaType: pick(st.introMediaType, ['image', 'video']),
  }
  const works = (Array.isArray(d.works) ? d.works : []).slice(0, MAX_WORKS).map((w: any, i: number) => ({
    id: str(w?.id, 40) || `w${i}`,
    title: str(w?.title, 120),
    description: str(w?.description, 500),
    category: categoryIds.includes(w?.category) ? w.category : '',
    tags: (Array.isArray(w?.tags) ? w.tags : []).slice(0, 5).map((t: unknown) => str(t, 30)).filter(Boolean),
    fit: w?.fit === 'contain' ? 'contain' : 'cover',
    images: (Array.isArray(w?.images) ? w.images : [])
      .slice(0, 4)
      .map((im: any) => ({ src: img(im?.src), alt: str(im?.alt, 200) }))
      .filter((im: { src?: string }) => im.src),
  }))
  return {
    profile: {
      name: str(d.profile?.name, 80),
      handle: str(d.profile?.handle, 40),
      tagline: str(d.profile?.tagline, 400),
      location: str(d.profile?.location, 80),
      email: str(d.profile?.email, 120),
      cvUrl: link(d.profile?.cvUrl),
    },
    badge: {
      name: str(d.badge?.name, 40),
      role: str(d.badge?.role, 24),
      photo: img(d.badge?.photo),
    },
    about: (Array.isArray(d.about) ? d.about : []).slice(0, 5).map((p: unknown) => str(p, 800)),
    skills: (Array.isArray(d.skills) ? d.skills : []).slice(0, 4).map((g: any) => ({
      group: str(g?.group, 40),
      items: (Array.isArray(g?.items) ? g.items : []).slice(0, 12).map((t: unknown) => str(t, 30)).filter(Boolean),
    })),
    works,
    categories,
    worksTitle: str(d.worksTitle, 60) || undefined,
    logo: img(d.logo),
    style,
  }
}

function sniffImage(buf: Buffer): { type: string; ext: string } | null {
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP')
    return { type: 'image/webp', ext: 'webp' }
  if (buf[0] === 0xff && buf[1] === 0xd8) return { type: 'image/jpeg', ext: 'jpg' }
  if (buf.toString('ascii', 1, 4) === 'PNG') return { type: 'image/png', ext: 'png' }
  if (buf.toString('ascii', 0, 4) === 'GIF8') return { type: 'image/gif', ext: 'gif' }
  if (buf.length > 12 && buf.toString('ascii', 4, 8) === 'ftyp') return { type: 'video/mp4', ext: 'mp4' }
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return { type: 'video/webm', ext: 'webm' }
  return null
}

// ─── Routes ─────────────────────────────────────────────────────────────────

/** POST /api/claim { slug } → { slug, token }. Reserves a link; the token is shown once. */
export async function claim(req: Request, store: Store) {
  const body = (await req.json().catch(() => ({}))) as { slug?: string }
  const slug = String(body.slug ?? '').trim().toLowerCase()
  if (!SLUG_RE.test(slug) || RESERVED.has(slug)) {
    return fail(400, 'bad_slug', 'ชื่อลิงก์ใช้ได้เฉพาะ a-z, 0-9 และ - ยาว 3–30 ตัว')
  }
  if (await readPage(store, slug)) return fail(409, 'taken', 'ชื่อลิงก์นี้มีคนใช้แล้ว ลองชื่ออื่น')
  const count = (await store.list('pages/')).length
  if (count >= MAX_SITES) {
    return fail(403, 'beta_full', `Beta เต็มแล้ว (${MAX_SITES} พอร์ต) ไว้เปิดรอบหน้านะ`)
  }
  const token = randomBytes(24).toString('base64url')
  const now = new Date().toISOString()
  await writePage(store, { slug, editHash: sha256(token), createdAt: now, updatedAt: now, data: null })
  return json({ slug, token })
}

/** POST /api/upload?slug=… (body: image bytes, header x-edit-token) → { url } */
export async function upload(req: Request, store: Store) {
  const slug = new URL(req.url).searchParams.get('slug') ?? ''
  const auth = await authorise(store, req, slug)
  if (auth.error) return auth.error
  const buf = Buffer.from(await req.arrayBuffer())
  const kind = sniffImage(buf)
  if (!kind) return fail(415, 'not_image', 'รองรับเฉพาะรูป WebP, JPEG, PNG, GIF หรือวิดีโอ MP4, WebM')
  const isVideo = kind.type.startsWith('video/')
  if (buf.length > (isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES)) {
    return fail(413, 'too_big', isVideo ? 'วิดีโอใหญ่เกิน 4 MB' : 'รูปใหญ่เกินไป')
  }
  const key = `${imgPrefix(slug)}${sha256(buf).slice(0, 20)}.${kind.ext}`
  // A year of caching is safe: the name changes whenever the content does.
  const url = await store.put(key, buf, kind.type, 31_536_000)
  return json({ url })
}

/** POST /api/save { slug, data } (header x-edit-token) → { ok, url } */
export async function save(req: Request, store: Store) {
  const text = await req.text()
  if (text.length > MAX_DATA_BYTES) return fail(413, 'too_big', 'ข้อมูลยาวเกินไป')
  const body = JSON.parse(text || '{}') as { slug?: string; data?: unknown }
  const slug = String(body.slug ?? '')
  const auth = await authorise(store, req, slug)
  if (auth.error) return auth.error
  const data = cleanData(body.data, url => store.isOwnUrl(url, imgPrefix(slug)))

  // Tidy up: delete this page's images that are no longer used.
  const used = new Set<string>([
    data.badge.photo ?? '',
    data.logo ?? '',
    data.style.backgroundImage ?? '',
    data.style.introMedia ?? '',
    ...data.works.flatMap(w => w.images.map((i: { src?: string }) => i.src!)),
  ])
  const files = await store.list(imgPrefix(slug))
  const unused = files.filter(f => !used.has(f.url))
  const videos = files.filter(f => !unused.includes(f) && /\.(mp4|webm)$/.test(f.key))
  if (videos.length > 1) return fail(413, 'too_many', 'ใช้วิดีโอได้ 1 ไฟล์ต่อพอร์ต')
  if (files.length - unused.length > MAX_IMAGES_PER_SITE) {
    return fail(413, 'too_many', `รูปรวมเกิน ${MAX_IMAGES_PER_SITE} รูป`)
  }
  await store.remove(unused.map(f => f.key))

  await writePage(store, { ...auth.page, updatedAt: new Date().toISOString(), data })
  return json({ ok: true, url: `/u/${slug}` })
}

/** GET /api/site?slug=… → the page's SiteData */
export async function site(req: Request, store: Store) {
  const slug = new URL(req.url).searchParams.get('slug') ?? ''
  if (!SLUG_RE.test(slug)) return fail(404, 'not_found', 'ไม่พบพอร์ตนี้')
  const page = await readPage(store, slug)
  if (!page?.data) return fail(404, 'not_found', 'ไม่พบพอร์ตนี้')
  return json({ slug, updatedAt: page.updatedAt, data: page.data }, 200, {
    // Cached at the edge for a minute so visits do not each read the store.
    'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600',
  })
}

/**
 * GET /api/admin → every page; DELETE /api/admin?slug=… → removes one.
 * Needs header x-admin-key equal to the ADMIN_KEY environment variable.
 */
export async function admin(req: Request, store: Store) {
  const key = process.env.ADMIN_KEY ?? ''
  const given = req.headers.get('x-admin-key') ?? ''
  if (!key || !sameHash(sha256(given), sha256(key))) return fail(403, 'forbidden', 'รหัสผู้ดูแลไม่ถูกต้อง')

  if (req.method === 'DELETE') {
    const slug = new URL(req.url).searchParams.get('slug') ?? ''
    if (!SLUG_RE.test(slug)) return fail(400, 'bad_slug', 'ชื่อลิงก์ไม่ถูกต้อง')
    const imgs = await store.list(imgPrefix(slug))
    await store.remove([pageKey(slug), ...imgs.map(f => f.key)])
    return json({ ok: true })
  }

  const [pages, imgs] = await Promise.all([store.list('pages/'), store.list('img/')])
  const bytes = [...pages, ...imgs].reduce((n, f) => n + f.size, 0)
  const rows = await Promise.all(
    pages.map(async f => {
      const slug = f.key.slice('pages/'.length, -'.json'.length)
      const page = await readPage(store, slug)
      const d = page?.data as { profile?: { name?: string }; works?: unknown[] } | null
      return {
        slug,
        name: d?.profile?.name ?? '',
        works: d?.works?.length ?? 0,
        createdAt: page?.createdAt,
        updatedAt: page?.updatedAt,
        isPublished: Boolean(page?.data),
      }
    }),
  )
  return json({ maxSites: MAX_SITES, bytes, pages: rows })
}

/** Routes a request by path; used by the Vite dev server. */
export async function route(req: Request, store: Store): Promise<Response> {
  const { pathname } = new URL(req.url)
  try {
    if (pathname === '/api/claim' && req.method === 'POST') return await claim(req, store)
    if (pathname === '/api/upload' && req.method === 'POST') return await upload(req, store)
    if (pathname === '/api/save' && req.method === 'POST') return await save(req, store)
    if (pathname === '/api/site' && req.method === 'GET') return await site(req, store)
    if (pathname === '/api/admin') return await admin(req, store)
    return fail(404, 'no_route', 'Not found')
  } catch (err) {
    console.error(err)
    return fail(500, 'server', 'มีบางอย่างผิดพลาด ลองใหม่อีกครั้ง')
  }
}

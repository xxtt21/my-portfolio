/** Browser side of the /api routes in server/api.ts. */
import type { SiteData } from '../siteData'

export class ApiError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, init)
  } catch {
    throw new ApiError('offline', 'เชื่อมต่อไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่')
  }
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(body?.error ?? 'server', body?.message ?? 'มีบางอย่างผิดพลาด ลองใหม่อีกครั้ง')
  return body as T
}

export const claimSlug = (slug: string) =>
  call<{ slug: string; token: string }>('/api/claim', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ slug }),
  })

export const uploadImage = (slug: string, token: string, image: Blob) =>
  call<{ url: string }>(`/api/upload?slug=${encodeURIComponent(slug)}`, {
    method: 'POST',
    headers: { 'x-edit-token': token, 'content-type': image.type || 'application/octet-stream' },
    body: image,
  })

export const savePage = (slug: string, token: string, data: SiteData) =>
  call<{ ok: true; url: string }>('/api/save', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-edit-token': token },
    body: JSON.stringify({ slug, data }),
  })

export const loadPage = (slug: string) =>
  call<{ slug: string; updatedAt: string; data: SiteData }>(`/api/site?slug=${encodeURIComponent(slug)}`)

export type AdminPage = {
  slug: string
  name: string
  works: number
  createdAt?: string
  updatedAt?: string
  isPublished: boolean
}

export const adminList = (key: string) =>
  call<{ maxSites: number; bytes: number; pages: AdminPage[] }>('/api/admin', {
    headers: { 'x-admin-key': key },
  })

export const adminDelete = (key: string, slug: string) =>
  call<{ ok: true }>(`/api/admin?slug=${encodeURIComponent(slug)}`, {
    method: 'DELETE',
    headers: { 'x-admin-key': key },
  })

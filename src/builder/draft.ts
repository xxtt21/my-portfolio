/**
 * Keeps the work in progress in this browser (IndexedDB), so a refresh or a closed tab
 * loses nothing. Images not yet published are stored as blobs and referred to in the
 * SiteData as "local:<id>".
 */
import type { SiteData } from '../siteData'

const DB = 'rtpmn-builder'
const VERSION = 1

export type Draft = {
  data: SiteData
  /** Set once a link has been claimed. */
  slug?: string
  token?: string
  publishedAt?: string
  /** Changed since the last publish. */
  isDirty?: boolean
}

export const LOCAL_PREFIX = 'local:'
export const isLocal = (src?: string) => Boolean(src?.startsWith(LOCAL_PREFIX))

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, VERSION)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('draft')
      req.result.createObjectStore('images')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function run<T>(store: 'draft' | 'images', mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await open()
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(store, mode)
    const req = fn(tx.objectStore(store))
    tx.oncomplete = () => {
      db.close()
      resolve(req.result)
    }
    tx.onerror = () => reject(tx.error)
  })
}

export const loadDraft = () => run<Draft | undefined>('draft', 'readonly', s => s.get('current'))
export const saveDraft = (d: Draft) => run('draft', 'readwrite', s => s.put(d, 'current'))

export async function putImage(blob: Blob) {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
  await run('images', 'readwrite', s => s.put(blob, id))
  return LOCAL_PREFIX + id
}

export const getImage = (ref: string) =>
  run<Blob | undefined>('images', 'readonly', s => s.get(ref.slice(LOCAL_PREFIX.length)))

export const deleteImage = (ref: string) =>
  run('images', 'readwrite', s => s.delete(ref.slice(LOCAL_PREFIX.length)))

/** Removes stored images that the draft no longer mentions. */
export async function pruneImages(keep: Set<string>) {
  const keys = await run<IDBValidKey[]>('images', 'readonly', s => s.getAllKeys())
  await Promise.all(
    keys.map(k => String(k)).filter(k => !keep.has(LOCAL_PREFIX + k)).map(k => deleteImage(LOCAL_PREFIX + k)),
  )
}

/** Every image reference a SiteData uses. */
export function imageRefs(data: SiteData): string[] {
  return [
    data.badge.photo,
    data.logo,
    data.style?.backgroundImage,
    data.style?.introMedia,
    ...data.works.flatMap(w => w.images.map(i => i.src)),
  ].filter(
    (s): s is string => Boolean(s),
  )
}

/** Returns a copy of data with each image reference replaced by map(ref). */
export function mapImages(data: SiteData, map: (src: string) => string): SiteData {
  return {
    ...data,
    badge: { ...data.badge, photo: data.badge.photo ? map(data.badge.photo) : undefined },
    logo: data.logo ? map(data.logo) : undefined,
    style: data.style && {
      ...data.style,
      backgroundImage: data.style.backgroundImage ? map(data.style.backgroundImage) : undefined,
      introMedia: data.style.introMedia ? map(data.style.introMedia) : undefined,
    },
    works: data.works.map(w => ({
      ...w,
      images: w.images.map(i => ({ ...i, src: map(i.src), thumb: i.thumb ? map(i.thumb) : undefined })),
    })),
  }
}

/**
 * Where portfolios made at /create are kept.
 * - On Vercel: Vercel Blob (needs BLOB_READ_WRITE_TOKEN, added when a Blob store is connected).
 * - In local dev: files in .local-blob/, served by the Vite dev server at /local-blob/.
 * Only this file knows which one is used, so moving to another store (e.g. Cloudflare R2)
 * means writing one more Store here.
 */
import { promises as fs } from 'node:fs'
import path from 'node:path'

export type StoredFile = { key: string; url: string; size: number }

export interface Store {
  /** Text of a file, or null if there is none. */
  getText(key: string): Promise<string | null>
  /** Writes a file and returns its public URL. */
  put(key: string, body: Buffer | string, contentType: string, maxAgeSeconds: number): Promise<string>
  list(prefix: string): Promise<StoredFile[]>
  remove(keys: string[]): Promise<void>
  /** True if url points at a file this store holds under prefix. */
  isOwnUrl(url: string, prefix: string): boolean
}

// ─── Vercel Blob ────────────────────────────────────────────────────────────

export function blobStore(): Store {
  // Imported lazily so local dev does not need the package's token checks.
  const sdk = import('@vercel/blob')
  return {
    async getText(key) {
      const { head, BlobNotFoundError } = await sdk
      try {
        const meta = await head(key)
        const res = await fetch(`${meta.url}?v=${meta.uploadedAt.getTime()}`, { cache: 'no-store' })
        return res.ok ? await res.text() : null
      } catch (err) {
        if (err instanceof BlobNotFoundError) return null
        throw err
      }
    },
    async put(key, body, contentType, maxAgeSeconds) {
      const { put } = await sdk
      const res = await put(key, body, {
        access: 'public',
        contentType,
        addRandomSuffix: false,
        allowOverwrite: true,
        cacheControlMaxAge: maxAgeSeconds,
      })
      return res.url
    },
    async list(prefix) {
      const { list } = await sdk
      const out: StoredFile[] = []
      let cursor: string | undefined
      do {
        const page = await list({ prefix, cursor, limit: 1000 })
        for (const b of page.blobs) out.push({ key: b.pathname, url: b.url, size: b.size })
        cursor = page.hasMore ? page.cursor : undefined
      } while (cursor)
      return out
    },
    async remove(keys) {
      if (keys.length === 0) return
      const { del } = await sdk
      await del(keys)
    },
    isOwnUrl(url, prefix) {
      try {
        const u = new URL(url)
        return (
          u.protocol === 'https:' &&
          u.hostname.endsWith('.public.blob.vercel-storage.com') &&
          u.pathname.startsWith(`/${prefix}`)
        )
      } catch {
        return false
      }
    },
  }
}

// ─── Local folder (dev only) ────────────────────────────────────────────────

export const LOCAL_URL_BASE = '/local-blob/'

export function folderStore(root: string): Store {
  const file = (key: string) => {
    const p = path.resolve(root, key)
    if (!p.startsWith(path.resolve(root))) throw new Error('Bad key')
    return p
  }
  return {
    async getText(key) {
      try {
        return await fs.readFile(file(key), 'utf8')
      } catch {
        return null
      }
    },
    async put(key, body) {
      await fs.mkdir(path.dirname(file(key)), { recursive: true })
      await fs.writeFile(file(key), body)
      return LOCAL_URL_BASE + key
    },
    async list(prefix) {
      const out: StoredFile[] = []
      const walk = async (dir: string) => {
        let entries: import('node:fs').Dirent[] = []
        try {
          entries = await fs.readdir(dir, { withFileTypes: true })
        } catch {
          return
        }
        for (const e of entries) {
          const full = path.join(dir, e.name)
          if (e.isDirectory()) await walk(full)
          else {
            const key = path.relative(root, full).split(path.sep).join('/')
            if (key.startsWith(prefix)) {
              out.push({ key, url: LOCAL_URL_BASE + key, size: (await fs.stat(full)).size })
            }
          }
        }
      }
      await walk(root)
      return out
    },
    async remove(keys) {
      await Promise.all(keys.map(k => fs.rm(file(k), { force: true })))
    },
    isOwnUrl(url, prefix) {
      return url.startsWith(LOCAL_URL_BASE + prefix)
    },
  }
}

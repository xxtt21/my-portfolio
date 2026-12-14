import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { route } from './server/api.ts'
import { folderStore, LOCAL_URL_BASE } from './server/store.ts'

/**
 * In `npm run dev`, answers /api/* with the same code the Vercel Functions run,
 * storing files in .local-blob/ instead of Vercel Blob.
 */
function localApi(): Plugin {
  const root = path.resolve('.local-blob')
  const store = folderStore(root)
  return {
    name: 'local-api',
    configureServer(server) {
      process.env.ADMIN_KEY ??= 'dev-admin'
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? '/'
        if (url.startsWith(LOCAL_URL_BASE)) {
          const key = decodeURIComponent(url.slice(LOCAL_URL_BASE.length).split('?')[0])
          const file = path.resolve(root, key)
          if (!file.startsWith(root)) return next()
          try {
            const body = await fs.readFile(file)
            const ext = path.extname(file)
            const types: Record<string, string> = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.json': 'application/json' }
            res.setHeader('content-type', types[ext] ?? 'application/octet-stream')
            res.end(body)
          } catch {
            res.statusCode = 404
            res.end()
          }
          return
        }
        if (!url.startsWith('/api/')) return next()
        const chunks: Buffer[] = []
        for await (const c of req) chunks.push(c as Buffer)
        const headers = new Headers()
        for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
        const request = new Request(`http://localhost${url}`, {
          method: req.method,
          headers,
          body: req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks),
        })
        const response = await route(request, store)
        res.statusCode = response.status
        response.headers.forEach((v, k) => res.setHeader(k, v))
        res.end(Buffer.from(await response.arrayBuffer()))
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localApi()],
})

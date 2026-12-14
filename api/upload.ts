// Vercel Function for /api/upload. The logic lives in server/api.ts.
import { route } from '../server/api.js'
import { blobStore } from '../server/store.js'

const store = blobStore()
const handle = (req: Request) => route(req, store)
export const POST = handle

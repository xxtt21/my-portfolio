// Vercel Function for /api/admin. The logic lives in server/api.ts.
import { route } from '../server/api.js'
import { blobStore } from '../server/store.js'

const store = blobStore()
const handle = (req: Request) => route(req, store)
export const GET = handle
export const DELETE = handle

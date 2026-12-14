/**
 * Shrinks pictures in the browser before they are kept or uploaded,
 * so each portfolio stays small on the free storage plan.
 */

export type Shrunk = { blob: Blob; width: number; height: number }

/** Resizes so the longest side is at most maxSide, and re-encodes as WebP (JPEG if WebP is unsupported). */
export async function shrinkImage(file: Blob, maxSide = 1400, quality = 0.8): Promise<Shrunk> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const encode = (type: string) =>
    new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, quality))
  let blob = await encode('image/webp')
  if (!blob || blob.type !== 'image/webp') blob = await encode('image/jpeg')
  if (!blob) throw new Error('Could not read this image')
  return { blob, width, height }
}

/** "my_poster-final.png" → "My poster final" */
export function titleFromFileName(name: string) {
  const base = name.replace(/\.[^.]+$/, '').replace(/[_\-.]+/g, ' ').trim()
  return base ? base[0].toUpperCase() + base.slice(1) : ''
}

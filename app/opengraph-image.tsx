import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

// The share image is a photo of our own homepage pool at midday
export const alt = 'Pool Atlas: the world\'s best hotel pools, ranked'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/jpeg'

export default async function Image() {
  const file = await readFile(join(process.cwd(), 'public/images/share-home.jpg'))
  return new Response(new Uint8Array(file), { headers: { 'Content-Type': contentType } })
}

import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    // Static, pre-sized photos; see lib/image-loader.ts and scripts/image-sizes.py
    loader: 'custom',
    loaderFile: './lib/image-loader.ts',
    deviceSizes: [640, 828, 1080, 1440, 1920],
    imageSizes: [256, 384],
  },
  turbopack: {
    root: __dirname,
  },
  async redirects() {
    return [
      // Phum Baitang was listed twice; the duplicate folds into the original listing
      { source: '/pools/phum-baitang-95', destination: '/pools/zannier-hotels-phum-baitang-19', permanent: true },
      { source: '/for-hotels/phum-baitang-95', destination: '/for-hotels/zannier-hotels-phum-baitang-19', permanent: true },
      // Villa Althea left the rankings in December 2026: no official site or photo to check it against
      { source: '/pools/villa-althea-85', destination: '/#rankings', permanent: false },
      { source: '/for-hotels/villa-althea-85', destination: '/for-hotels', permanent: false },
      // COMO stopped managing Laucala in 2026; the listing now uses the island's own name
      { source: '/pools/como-laucala-island-20', destination: '/pools/laucala-island-20', permanent: true },
      { source: '/for-hotels/como-laucala-island-20', destination: '/for-hotels/laucala-island-20', permanent: true },
      { source: '/pools/the-last-hotel-48', destination: '/pools/hyatt-centric-downtown-st-louis-48', permanent: true },
      { source: '/for-hotels/the-last-hotel-48', destination: '/for-hotels/hyatt-centric-downtown-st-louis-48', permanent: true },
      // The media kit became the Advertise page (Nov 2026)
      { source: '/media-kit', destination: '/advertise', permanent: true },
      // People type these; the rankings live on the homepage
      { source: '/rankings', destination: '/#rankings', permanent: true },
      { source: '/top-100', destination: '/#rankings', permanent: true },
      { source: '/methodology', destination: '/about#how-we-rank', permanent: true },
    ]
  },
}

export default nextConfig

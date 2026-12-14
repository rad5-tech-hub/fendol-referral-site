import type { NextConfig } from 'next'

const API_PROXY_TARGET = (
  process.env.NEXT_PUBLIC_API_BASE_URL || 'https://57l1rs8m-3000.eun1.devtunnels.ms'
).replace(/\/+$/, '')

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${API_PROXY_TARGET}/api/:path*`,
      },
    ]
  },
}

export default nextConfig

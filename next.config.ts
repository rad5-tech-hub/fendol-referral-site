import type { NextConfig } from 'next'

const API_PROXY_TARGET = (
  process.env.NEXT_PUBLIC_API_BASE_URL || 'https://dev-referral.fendolgroup.com'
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

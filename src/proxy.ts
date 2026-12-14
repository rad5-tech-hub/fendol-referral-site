import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const SESSION_COOKIE = 'fendol_session'

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const hasSessionCookie = Boolean(request.cookies.get(SESSION_COOKIE)?.value)
  const hasBearerHeader = Boolean(request.headers.get('authorization')?.startsWith('Bearer '))
  const isAuthed = hasSessionCookie || hasBearerHeader

  // Protect Agent Portal API routes
  if (pathname.startsWith('/api/agent')) {
    if (!isAuthed) {
      return NextResponse.json(
        { error: 'Authentication required. Please log in to continue.', code: 'NO_TOKEN' },
        { status: 401 }
      )
    }
    return NextResponse.next()
  }

  // Protect Agent Portal pages and Welcome page
  if (pathname === '/welcome' || pathname === '/agent' || pathname.startsWith('/agent/')) {
    if (!hasSessionCookie) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('next', pathname + search)
      return NextResponse.redirect(loginUrl)
    }
    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/agent', '/agent/:path*', '/welcome', '/api/agent/:path*'],
}

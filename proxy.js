import { NextResponse } from 'next/server'
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth'

const PUBLIC_PAGE_PATHS = ['/login']
const PUBLIC_API_PREFIXES = ['/api/auth/']

export async function proxy(request) {
  const { pathname } = request.nextUrl

  const isPublicApi = PUBLIC_API_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  )
  if (isPublicApi) {
    return NextResponse.next()
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value
  const session = await verifySessionToken(token)
  const isAuthenticated = Boolean(session?.username)

  // API routes return 401 JSON instead of redirecting to HTML
  if (pathname.startsWith('/api/')) {
    if (!isAuthenticated) {
      return NextResponse.json(
        { success: false, message: 'Authentication required. Please log in.' },
        { status: 401 }
      )
    }
    return NextResponse.next()
  }

  const isPublicPage = PUBLIC_PAGE_PATHS.includes(pathname)

  if (!isAuthenticated && !isPublicPage) {
    const loginUrl = new URL('/login', request.url)
    if (pathname !== '/') {
      loginUrl.searchParams.set('next', pathname)
    }
    return NextResponse.redirect(loginUrl)
  }

  if (isAuthenticated && isPublicPage) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico)$).*)',
  ],
}

import { NextResponse } from 'next/server'
import {
  createSessionToken,
  getDefaultUsername,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from '@/lib/auth'

export async function POST(req) {
  try {
    const body = await req.json()
    const username = String(body?.username || '').trim()
    const password = String(body?.password || '')

    const expectedUsername = getDefaultUsername().trim()
    const expectedPassword = process.env.ADMIN_PASSWORD || 'Pass@123'

    if (
      username.toLowerCase() !== expectedUsername.toLowerCase() ||
      password !== expectedPassword
    ) {
      return NextResponse.json(
        { success: false, message: 'Invalid username or password. Please check your credentials.' },
        { status: 401 }
      )
    }

    const token = await createSessionToken(expectedUsername)
    const isHttps =
      req.headers.get('x-forwarded-proto') === 'https' ||
      req.nextUrl.protocol === 'https:'

    const response = NextResponse.json({
      success: true,
      username: expectedUsername,
      message: 'Signed in successfully.',
    })

    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(isHttps)
    )

    return response
  } catch (err) {
    console.error('Login error:', err)
    return NextResponse.json(
      { success: false, message: 'Unable to process login request.' },
      { status: 500 }
    )
  }
}

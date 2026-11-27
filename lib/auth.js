import { SignJWT, jwtVerify } from 'jose'

export const SESSION_COOKIE_NAME = 'altruisty_session'
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7 // 7 days

function getSecretKey() {
  const secret =
    process.env.AUTH_SECRET ||
    process.env.ADMIN_PASSWORD ||
    'altruisty-fallback-dev-secret-change-me'
  return new TextEncoder().encode(secret)
}

export function getDefaultUsername() {
  return process.env.ADMIN_USERNAME || 'altruisty@altruistyinnovation.com'
}

export async function createSessionToken(username) {
  return new SignJWT({ username, role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSecretKey())
}

export async function verifySessionToken(token) {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ['HS256'],
    })
    return payload
  } catch {
    return null
  }
}

export function getSessionCookieOptions(isHttps) {
  return {
    httpOnly: true,
    secure: Boolean(isHttps),
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DURATION_SECONDS,
  }
}

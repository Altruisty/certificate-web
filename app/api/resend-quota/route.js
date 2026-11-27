import { NextResponse } from 'next/server'
import { getRealtimeResendQuota } from '@/lib/resend-usage'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const quota = await getRealtimeResendQuota()
    return NextResponse.json(
      { success: true, ...quota },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (err) {
    console.error('Resend quota error:', err)
    return NextResponse.json(
      { success: false, message: err.message || 'Failed to fetch Resend quota' },
      { status: 500 }
    )
  }
}

import { NextResponse } from 'next/server'
import { getSentEmails, isDatabaseConfigured } from '@/lib/db'
import { getRealtimeResendQuota } from '@/lib/resend-usage'

export const dynamic = 'force-dynamic'

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url)
    const docType = searchParams.get('type') || ''
    const status = searchParams.get('status') || ''
    const search = searchParams.get('search') || ''
    const limit = Math.min(Math.max(Number(searchParams.get('limit') || 100), 1), 250)

    const [quota, dbData] = await Promise.all([
      getRealtimeResendQuota(),
      isDatabaseConfigured()
        ? getSentEmails({ docType, status, search, limit })
            .then((data) => ({ configured: true, ...data, error: null }))
            .catch((err) => ({
              configured: true,
              rows: [],
              stats: {
                total_count: 0,
                sent_count: 0,
                failed_count: 0,
                offer_count: 0,
                completion_count: 0,
                sent_today_utc: 0,
              },
              error: err.message || 'Failed to query Neon database.',
            }))
        : Promise.resolve({
            configured: false,
            rows: [],
            stats: {
              total_count: 0,
              sent_count: 0,
              failed_count: 0,
              offer_count: 0,
              completion_count: 0,
              sent_today_utc: 0,
            },
            error: 'DATABASE_URL is not configured with a Neon connection string in .env.local.',
          }),
    ])

    // Enrich DB rows with real-time delivery status from Resend when available
    const statusByResendId = quota?.statusByResendId || {}
    const enrichedRows = (dbData.rows || []).map((row) => ({
      ...row,
      resend_event:
        row.resend_id && statusByResendId[row.resend_id]
          ? statusByResendId[row.resend_id].lastEvent
          : null,
    }))

    return NextResponse.json(
      {
        success: true,
        database: {
          configured: dbData.configured,
          error: dbData.error,
          stats: dbData.stats,
          rows: enrichedRows,
        },
        quota,
      },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (err) {
    console.error('Sent emails API error:', err)
    return NextResponse.json(
      { success: false, message: err.message || 'Failed to load sent emails.' },
      { status: 500 }
    )
  }
}

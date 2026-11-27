import { Resend } from 'resend'

const DEFAULT_FREE_DAILY_LIMIT = 100
const DEFAULT_FREE_MONTHLY_LIMIT = 3000

export function isResendConfigured() {
  const apiKey = process.env.RESEND_API_KEY
  return Boolean(apiKey && apiKey !== 're_your_api_key_here')
}

function getUtcDayBounds() {
  const now = new Date()
  const startOfDayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0)
  )
  const nextMidnightUtc = new Date(startOfDayUtc.getTime() + 24 * 60 * 60 * 1000)
  const startOfMonthUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0)
  )
  const nextMonthUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0, 0)
  )
  return { startOfDayUtc, nextMidnightUtc, startOfMonthUtc, nextMonthUtc }
}

/**
 * Fetches real-time usage and recent email events directly from Resend.
 * Primary source: `resend.usage.get()` (Resend `/usage` endpoint).
 * Secondary/fallback source: `resend.emails.list()` counting emails in the current UTC day.
 */
export async function getRealtimeResendQuota() {
  const { startOfDayUtc, nextMidnightUtc, nextMonthUtc } = getUtcDayBounds()

  if (!isResendConfigured()) {
    return {
      configured: false,
      source: 'unconfigured',
      message: 'RESEND_API_KEY is not configured in .env.local.',
      daily: {
        used: 0,
        limit: DEFAULT_FREE_DAILY_LIMIT,
        remaining: DEFAULT_FREE_DAILY_LIMIT,
        sent: 0,
        received: 0,
        resetsAt: nextMidnightUtc.toISOString(),
        unlimited: false,
      },
      monthly: {
        used: 0,
        limit: DEFAULT_FREE_MONTHLY_LIMIT,
        remaining: DEFAULT_FREE_MONTHLY_LIMIT,
        sent: 0,
        received: 0,
        resetsAt: nextMonthUtc.toISOString(),
        unlimited: false,
      },
      rateLimit: { limit: 10, duration: '1s' },
      recentEmails: [],
      statusByResendId: {},
      fetchedAt: new Date().toISOString(),
    }
  }

  const resend = new Resend(process.env.RESEND_API_KEY)

  const [usageRes, listRes] = await Promise.allSettled([
    resend.usage.get(),
    resend.emails.list({ limit: 100 }),
  ])

  const recentEmails =
    listRes.status === 'fulfilled' && !listRes.value.error && Array.isArray(listRes.value.data?.data)
      ? listRes.value.data.data
      : []

  const statusByResendId = {}
  let listedTodayCount = 0
  for (const item of recentEmails) {
    if (item?.id) {
      statusByResendId[item.id] = {
        lastEvent: item.last_event || 'sent',
        createdAt: item.created_at,
      }
    }
    if (item?.created_at) {
      const created = new Date(item.created_at)
      if (created >= startOfDayUtc && created < nextMidnightUtc) {
        listedTodayCount += 1
      }
    }
  }

  if (usageRes.status === 'fulfilled' && !usageRes.value.error && usageRes.value.data) {
    const u = usageRes.value.data
    const dailyLimit = u.emails?.daily?.limit
    const dailyUsed = u.emails?.daily?.used ?? listedTodayCount
    const dailyUnlimited = dailyLimit === null || dailyLimit === undefined

    const monthlyLimit = u.emails?.monthly?.limit
    const monthlyUsed = u.emails?.monthly?.used ?? 0
    const monthlyUnlimited = monthlyLimit === null || monthlyLimit === undefined

    return {
      configured: true,
      source: 'resend_usage_api',
      daily: {
        used: dailyUsed,
        limit: dailyUnlimited ? null : dailyLimit,
        remaining: dailyUnlimited ? null : Math.max(0, dailyLimit - dailyUsed),
        sent: u.emails?.daily?.sent ?? dailyUsed,
        received: u.emails?.daily?.received ?? 0,
        resetsAt: u.emails?.daily?.resets_at || nextMidnightUtc.toISOString(),
        unlimited: dailyUnlimited,
      },
      monthly: {
        used: monthlyUsed,
        limit: monthlyUnlimited ? null : monthlyLimit,
        remaining: monthlyUnlimited ? null : Math.max(0, monthlyLimit - monthlyUsed),
        sent: u.emails?.monthly?.sent ?? monthlyUsed,
        received: u.emails?.monthly?.received ?? 0,
        resetsAt: u.emails?.monthly?.resets_at || nextMonthUtc.toISOString(),
        unlimited: monthlyUnlimited,
      },
      rateLimit: u.rate_limit || { limit: 10, duration: '1s' },
      recentEmails,
      statusByResendId,
      fetchedAt: new Date().toISOString(),
    }
  }

  // Fallback when API key is sending-only / restricted from /usage
  const listHeaders =
    listRes.status === 'fulfilled' ? listRes.value?.headers || {} : {}
  const headerDailyUsed = Number(listHeaders['x-resend-daily-quota'])
  const headerMonthlyUsed = Number(listHeaders['x-resend-monthly-quota'])

  const dailyUsed = Number.isFinite(headerDailyUsed) ? headerDailyUsed : listedTodayCount
  const monthlyUsed = Number.isFinite(headerMonthlyUsed)
    ? headerMonthlyUsed
    : recentEmails.length

  const usageErrorMsg =
    usageRes.status === 'fulfilled'
      ? usageRes.value?.error?.message
      : usageRes.reason?.message

  const listErrorMsg =
    listRes.status === 'fulfilled'
      ? listRes.value?.error?.message
      : listRes.reason?.message

  return {
    configured: true,
    source: recentEmails.length > 0 || listRes.status === 'fulfilled' ? 'resend_emails_list' : 'fallback',
    warning: usageErrorMsg || listErrorMsg || null,
    daily: {
      used: dailyUsed,
      limit: DEFAULT_FREE_DAILY_LIMIT,
      remaining: Math.max(0, DEFAULT_FREE_DAILY_LIMIT - dailyUsed),
      sent: dailyUsed,
      received: 0,
      resetsAt: nextMidnightUtc.toISOString(),
      unlimited: false,
    },
    monthly: {
      used: monthlyUsed,
      limit: DEFAULT_FREE_MONTHLY_LIMIT,
      remaining: Math.max(0, DEFAULT_FREE_MONTHLY_LIMIT - monthlyUsed),
      sent: monthlyUsed,
      received: 0,
      resetsAt: nextMonthUtc.toISOString(),
      unlimited: false,
    },
    rateLimit: { limit: 10, duration: '1s' },
    recentEmails,
    statusByResendId,
    fetchedAt: new Date().toISOString(),
  }
}

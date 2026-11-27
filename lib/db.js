import { neon } from '@neondatabase/serverless'

let tableInitialized = false

export function isDatabaseConfigured() {
  const url = process.env.DATABASE_URL
  if (!url) return false
  if (url.includes('ep-your-endpoint') || url.includes('your_password')) {
    return false
  }
  return url.startsWith('postgres://') || url.startsWith('postgresql://')
}

export function getSql() {
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_URL is not configured with a valid Neon PostgreSQL connection string.')
  }
  return neon(process.env.DATABASE_URL)
}

export async function ensureSentEmailsTable() {
  const sql = getSql()
  if (tableInitialized) return sql

  await sql`
    CREATE TABLE IF NOT EXISTS sent_emails (
      id SERIAL PRIMARY KEY,
      resend_id TEXT,
      document_type TEXT NOT NULL,
      candidate_name TEXT NOT NULL,
      recipient_email TEXT NOT NULL,
      domain TEXT,
      reg_id TEXT,
      subject TEXT NOT NULL,
      from_email TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'sent',
      error_message TEXT,
      batch_id TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `

  await sql`
    CREATE INDEX IF NOT EXISTS idx_sent_emails_created_at
    ON sent_emails (created_at DESC)
  `

  tableInitialized = true
  return sql
}

export async function logSentEmail({
  resendId = null,
  documentType,
  candidateName,
  recipientEmail,
  domain = null,
  regId = null,
  subject,
  fromEmail,
  status = 'sent',
  errorMessage = null,
  batchId = null,
}) {
  if (!isDatabaseConfigured()) {
    return { logged: false, reason: 'DATABASE_URL not configured' }
  }

  try {
    const sql = await ensureSentEmailsTable()
    const rows = await sql`
      INSERT INTO sent_emails (
        resend_id,
        document_type,
        candidate_name,
        recipient_email,
        domain,
        reg_id,
        subject,
        from_email,
        status,
        error_message,
        batch_id
      ) VALUES (
        ${resendId},
        ${documentType},
        ${candidateName},
        ${recipientEmail},
        ${domain},
        ${regId},
        ${subject},
        ${fromEmail},
        ${status},
        ${errorMessage},
        ${batchId}
      )
      RETURNING id, created_at
    `
    return { logged: true, row: rows[0] }
  } catch (err) {
    console.error('Neon DB logSentEmail error:', err)
    return { logged: false, reason: err.message }
  }
}

export async function getSentEmails({
  docType = '',
  status = '',
  search = '',
  limit = 100,
  offset = 0,
} = {}) {
  const sql = await ensureSentEmailsTable()

  const normalizedType = docType === 'offer' || docType === 'completion' ? docType : ''
  const normalizedStatus = status === 'sent' || status === 'failed' ? status : ''
  const q = (search || '').trim()
  const likePattern = `%${q}%`

  const rows = await sql`
    SELECT
      id,
      resend_id,
      document_type,
      candidate_name,
      recipient_email,
      domain,
      reg_id,
      subject,
      from_email,
      status,
      error_message,
      batch_id,
      created_at
    FROM sent_emails
    WHERE (${normalizedType} = '' OR document_type = ${normalizedType})
      AND (${normalizedStatus} = '' OR status = ${normalizedStatus})
      AND (
        ${q} = ''
        OR candidate_name ILIKE ${likePattern}
        OR recipient_email ILIKE ${likePattern}
        OR COALESCE(reg_id, '') ILIKE ${likePattern}
        OR COALESCE(domain, '') ILIKE ${likePattern}
      )
    ORDER BY created_at DESC
    LIMIT ${limit}
    OFFSET ${offset}
  `

  const statsRows = await sql`
    SELECT
      COUNT(*)::int AS total_count,
      COUNT(*) FILTER (WHERE status = 'sent')::int AS sent_count,
      COUNT(*) FILTER (WHERE status = 'failed')::int AS failed_count,
      COUNT(*) FILTER (WHERE document_type = 'offer' AND status = 'sent')::int AS offer_count,
      COUNT(*) FILTER (WHERE document_type = 'completion' AND status = 'sent')::int AS completion_count,
      COUNT(*) FILTER (WHERE status = 'sent' AND created_at >= date_trunc('day', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC')::int AS sent_today_utc
    FROM sent_emails
  `

  return {
    rows,
    stats: statsRows[0] || {
      total_count: 0,
      sent_count: 0,
      failed_count: 0,
      offer_count: 0,
      completion_count: 0,
      sent_today_utc: 0,
    },
  }
}

'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import SettingsMenu, { LogoutButton } from '@/components/SettingsMenu'

function formatCountdown(targetIso) {
  if (!targetIso) return { text: '--:--:--', expired: false }
  const diffMs = new Date(targetIso).getTime() - Date.now()
  if (diffMs <= 0) return { text: '00:00:00', expired: true }
  const totalSec = Math.floor(diffMs / 1000)
  const hrs = String(Math.floor(totalSec / 3600)).padStart(2, '0')
  const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0')
  const secs = String(totalSec % 60).padStart(2, '0')
  return { text: `${hrs}:${mins}:${secs}`, expired: false }
}

function formatDateTime(iso) {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export default function SentEmailsPage() {
  const [rows, setRows] = useState([])
  const [stats, setStats] = useState({
    total_count: 0,
    sent_count: 0,
    failed_count: 0,
    offer_count: 0,
    completion_count: 0,
    sent_today_utc: 0,
  })
  const [dbStatus, setDbStatus] = useState({ configured: true, error: null })
  const [quota, setQuota] = useState(null)

  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [countdown, setCountdown] = useState({ text: '--:--:--', expired: false })

  const applyPayload = useCallback((data) => {
    if (data?.success) {
      setRows(data.database?.rows || [])
      if (data.database?.stats) setStats(data.database.stats)
      setDbStatus({
        configured: Boolean(data.database?.configured),
        error: data.database?.error || null,
      })
      setQuota(data.quota || null)
    }
  }, [])

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams()
    if (typeFilter) params.set('type', typeFilter)
    if (statusFilter) params.set('status', statusFilter)
    if (search.trim()) params.set('search', search.trim())
    return params.toString()
  }, [typeFilter, statusFilter, search])

  const loadData = useCallback(
    async (isBackground = false) => {
      try {
        if (!isBackground) setLoading(true)
        else setRefreshing(true)

        const res = await fetch(`/api/sent-emails?${buildQueryString()}`, {
          cache: 'no-store',
        })
        if (!res.ok) return
        const data = await res.json()
        applyPayload(data)
      } catch (err) {
        console.error('Failed to load sent emails:', err)
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [buildQueryString, applyPayload]
  )

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const res = await fetch(`/api/sent-emails?${buildQueryString()}`, {
          cache: 'no-store',
        })
        if (!res.ok || !active) return
        const data = await res.json()
        if (active) applyPayload(data)
      } catch (err) {
        console.error('Failed to load sent emails:', err)
      } finally {
        if (active) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    })()
    return () => {
      active = false
    }
  }, [buildQueryString, applyPayload])

  // Auto-sync live Resend quota & DB status every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      loadData(true)
    }, 30000)
    return () => clearInterval(interval)
  }, [loadData])

  // Real-time countdown to daily Resend UTC reset; re-fetches automatically on reset
  useEffect(() => {
    const targetIso = quota?.daily?.resetsAt
    if (!targetIso) return

    let resetTriggered = false
    const tick = () => {
      const next = formatCountdown(targetIso)
      setCountdown(next)
      if (next.expired && !resetTriggered) {
        resetTriggered = true
        loadData(true)
      }
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [quota?.daily?.resetsAt, loadData])

  const daily = quota?.daily
  const monthly = quota?.monthly
  const dailyPct =
    daily && !daily.unlimited && daily.limit
      ? Math.min(100, Math.round((daily.remaining / daily.limit) * 100))
      : 100

  return (
    <div className="min-h-screen bg-ambient-light text-slate-900 flex flex-col w-full max-w-full overflow-x-hidden">
      {/* ─── Header / Navbar ─── */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl shadow-xs">
        <div className="max-w-[1440px] mx-auto w-full px-3 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <img
                src="/Altruisty-logo.png"
                alt="Altruisty Innovation Pvt Ltd"
                className="h-10 sm:h-11 w-auto max-w-[135px] sm:max-w-[175px] object-contain"
              />
            </Link>
            <span className="hidden sm:inline-block h-5 w-px bg-slate-200" />
            <span className="hidden sm:inline-block text-xs font-bold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200/60 truncate">
              Send Emails &amp; Live Quota
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100/80 hover:bg-slate-200/80 border border-slate-200/80 transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="m15 18-6-6 6-6" />
              </svg>
              <span className="hidden xs:inline">Studio</span>
            </Link>
            <SettingsMenu currentPath="/sent-emails" />
            <LogoutButton compact />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
        {/* ─── Top Real-time Resend Quota + Daily Reset Panel ─── */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          <div className="lg:col-span-7 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white p-5 sm:p-7 shadow-xl flex flex-col justify-between gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse-dot" />
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-blue-200">
                  Real-Time Resend Quota
                </span>
                {quota?.source && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-blue-100 border border-white/10">
                    {quota.source === 'resend_usage_api'
                      ? 'Resend /usage API'
                      : quota.source === 'resend_emails_list'
                      ? 'Resend /emails Sync'
                      : 'Setup Required'}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => loadData(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 border border-white/15 transition-colors cursor-pointer"
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  className={refreshing ? 'animate-spin' : ''}
                >
                  <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                  <path d="M21 3v5h-5" />
                </svg>
                <span>{refreshing ? 'Syncing...' : 'Sync Live'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
              <div className="sm:col-span-2 space-y-2">
                <p className="text-xs font-medium text-slate-300">Emails Remaining Today</p>
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <span className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight">
                    {daily ? (daily.unlimited ? 'Unlimited' : daily.remaining) : '--'}
                  </span>
                  {daily && !daily.unlimited && (
                    <span className="text-sm text-slate-300 font-medium">
                      of {daily.limit} daily cap
                    </span>
                  )}
                </div>
                {daily && !daily.unlimited && (
                  <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden mt-2">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-sky-400 to-blue-500 transition-all duration-500"
                      style={{ width: `${dailyPct}%` }}
                    />
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 pt-1">
                  <span>Used Today: <strong className="text-white">{daily?.used ?? 0}</strong></span>
                  <span>
                    Monthly Left:{' '}
                    <strong className="text-white">
                      {monthly
                        ? monthly.unlimited
                          ? 'Unlimited'
                          : `${monthly.remaining} / ${monthly.limit}`
                        : '--'}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Live Daily Reset Countdown Box */}
              <div className="rounded-2xl bg-white/10 border border-white/15 p-4 flex flex-col justify-center">
                <span className="text-[10px] font-mono uppercase tracking-wider text-blue-200">
                  Daily Reset In
                </span>
                <span className="font-mono text-2xl sm:text-3xl font-bold text-white mt-1 tabular-nums">
                  {countdown.text}
                </span>
                <span className="text-[11px] text-slate-300 mt-1">
                  Auto-resets at 00:00 UTC
                </span>
              </div>
            </div>

            {quota?.fetchedAt && (
              <div className="text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                <span>Domain: altruistyinnovation.com</span>
                <span>Last synced: {formatDateTime(quota.fetchedAt)}</span>
              </div>
            )}
          </div>

          {/* Neon DB Summary Stats */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 card-elevation flex flex-col justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Total Dispatched
              </span>
              <div className="mt-2">
                <span className="font-display text-3xl font-extrabold text-slate-900">
                  {stats.sent_count}
                </span>
                <p className="text-xs text-slate-500 mt-1">Logged in Neon DB</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 card-elevation flex flex-col justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                Offer Letters
              </span>
              <div className="mt-2">
                <span className="font-display text-3xl font-extrabold text-slate-900">
                  {stats.offer_count}
                </span>
                <p className="text-xs text-slate-500 mt-1">Successful sends</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 card-elevation flex flex-col justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                Certificates
              </span>
              <div className="mt-2">
                <span className="font-display text-3xl font-extrabold text-slate-900">
                  {stats.completion_count}
                </span>
                <p className="text-xs text-slate-500 mt-1">Successful sends</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 card-elevation flex flex-col justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-red-500">
                Failed / Errors
              </span>
              <div className="mt-2">
                <span className="font-display text-3xl font-extrabold text-slate-900">
                  {stats.failed_count}
                </span>
                <p className="text-xs text-slate-500 mt-1">Logged failures</p>
              </div>
            </div>
          </div>
        </section>

        {/* Neon DB Configuration Notice (if placeholder) */}
        {(!dbStatus.configured || dbStatus.error) && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 sm:p-5 text-amber-900 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <strong className="font-bold block">Neon PostgreSQL Connection Required</strong>
              <p className="mt-0.5 text-amber-800">
                {dbStatus.error ||
                  'Update DATABASE_URL in .env.local with your Neon Postgres connection string to persist and browse email history.'}
              </p>
            </div>
            <Link
              href="/bulk-send"
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-900 text-white hover:bg-amber-800 shrink-0 text-center"
            >
              Open Bulk Send
            </Link>
          </div>
        )}

        {/* ─── Filters & Search Bar ─── */}
        <section className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 card-elevation space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                Sent Email History
              </h2>
              <p className="text-xs text-slate-500">
                Stored persistently in Neon PostgreSQL and enriched with live Resend status
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, Reg ID..."
                className="w-full sm:w-64 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm outline-none focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              />

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 outline-none focus:border-blue-600 focus:bg-white"
              >
                <option value="">All Documents</option>
                <option value="offer">Offer Letters</option>
                <option value="completion">Certificates</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 outline-none focus:border-blue-600 focus:bg-white"
              >
                <option value="">All Statuses</option>
                <option value="sent">Sent</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="py-14 text-center text-sm text-slate-500">
              Loading email history &amp; live Resend metrics...
            </div>
          ) : rows.length === 0 ? (
            <div className="py-12 text-center space-y-2 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
              <p className="text-sm font-bold text-slate-700">No sent emails recorded yet</p>
              <p className="text-xs text-slate-500">
                Send an offer letter or completion certificate to see it logged here automatically.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="py-3 px-3">Candidate</th>
                      <th className="py-3 px-3">Type</th>
                      <th className="py-3 px-3">Domain &amp; Reg ID</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Resend Event</th>
                      <th className="py-3 px-3 text-right">Dispatched At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {rows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-slate-900">{row.candidate_name}</div>
                          <div className="text-xs text-slate-500">{row.recipient_email}</div>
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                              row.document_type === 'completion'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200/70'
                                : 'bg-blue-50 text-blue-700 border-blue-200/70'
                            }`}
                          >
                            {row.document_type === 'completion' ? 'Certificate' : 'Offer Letter'}
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="text-xs font-semibold text-slate-700">
                            {row.domain || '—'}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400">
                            {row.reg_id ? `#${row.reg_id}` : '—'}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                              row.status === 'sent'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-red-50 text-red-700 border-red-200'
                            }`}
                          >
                            {row.status === 'sent' ? 'Sent' : 'Failed'}
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          {row.resend_event ? (
                            <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                              {row.resend_event}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">
                              {row.resend_id ? row.resend_id.slice(0, 12) + '…' : '—'}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right text-xs text-slate-500 whitespace-nowrap">
                          {formatDateTime(row.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="md:hidden space-y-3">
                {rows.map((row) => (
                  <div
                    key={row.id}
                    className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-slate-900 truncate">
                          {row.candidate_name}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {row.recipient_email}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          row.status === 'sent'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                      >
                        {row.status === 'sent' ? 'Sent' : 'Failed'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold border ${
                          row.document_type === 'completion'
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200/70'
                            : 'bg-blue-50 text-blue-700 border-blue-200/70'
                        }`}
                      >
                        {row.document_type === 'completion' ? 'Certificate' : 'Offer Letter'}
                      </span>
                      {row.domain && (
                        <span className="text-slate-600 font-medium">{row.domain}</span>
                      )}
                      {row.reg_id && (
                        <span className="font-mono text-slate-400">#{row.reg_id}</span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-200/60">
                      <span>{row.resend_event ? `Resend: ${row.resend_event}` : 'Logged'}</span>
                      <span>{formatDateTime(row.created_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  )
}

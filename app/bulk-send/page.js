'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import OfferPreview from '@/components/OfferPreview'
import CompletionPreview from '@/components/CompletionPreview'
import SettingsMenu, { LogoutButton } from '@/components/SettingsMenu'

function createDefaultRow(index = 1) {
  return {
    id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    candidateName: '',
    email: '',
    domain: 'Data Analytics',
    date: '02-5-2026',
    startDate: '4-5-2026',
    endDate: '4-6-2026',
    duration: '1 month',
    regId: String(1252025935 + index),
    status: 'pending', // 'pending' | 'generating' | 'sending' | 'sent' | 'failed'
    errorMessage: '',
    resendId: '',
  }
}

export default function BulkSendPage() {
  const router = useRouter()
  const [docType, setDocType] = useState('offer') // 'offer' | 'completion'
  const [rows, setRows] = useState(() => [
    {
      ...createDefaultRow(1),
      candidateName: 'S Sandeep Kumaar',
      email: '',
      regId: '1252025936',
    },
    {
      ...createDefaultRow(2),
      candidateName: 'Aditya Sharma',
      email: '',
      domain: 'Full Stack Development',
      duration: '2 months',
      regId: '1252025937',
    },
  ])

  const [sharedDefaults, setSharedDefaults] = useState({
    domain: 'Data Analytics',
    date: '02-5-2026',
    startDate: '4-5-2026',
    endDate: '4-6-2026',
    duration: '1 month',
    startingRegId: '1252025936',
  })

  const [pasteText, setPasteText] = useState('')
  const [showImport, setShowImport] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })

  const [quota, setQuota] = useState(null)
  const [quotaLoading, setQuotaLoading] = useState(true)

  const [stagingFields, setStagingFields] = useState(null)
  const stagingRef = useRef(null)

  const [previewRow, setPreviewRow] = useState(null)

  const fetchQuota = useCallback(async () => {
    try {
      setQuotaLoading(true)
      const res = await fetch('/api/resend-quota', { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        setQuota(data)
      }
    } catch (err) {
      console.error('Quota fetch error:', err)
    } finally {
      setQuotaLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const res = await fetch('/api/resend-quota', { cache: 'no-store' })
        if (res.ok && active) {
          const data = await res.json()
          setQuota(data)
        }
      } catch (err) {
        console.error('Quota fetch error:', err)
      } finally {
        if (active) setQuotaLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const updateRow = (id, key, value) => {
    setRows((prev) =>
      prev.map((row) =>
        row.id === id
          ? {
              ...row,
              [key]: value,
              ...(row.status === 'failed' ? { status: 'pending', errorMessage: '' } : {}),
            }
          : row
      )
    )
  }

  const addRow = () => {
    setRows((prev) => [createDefaultRow(prev.length + 1), ...prev])
  }

  const removeRow = (id) => {
    if (rows.length <= 1) {
      toast.error('At least one recipient row is required.')
      return
    }
    setRows((prev) => prev.filter((r) => r.id !== id))
  }

  const applySharedToAll = () => {
    const baseReg = Number(sharedDefaults.startingRegId)
    setRows((prev) =>
      prev.map((row, idx) => ({
        ...row,
        domain: sharedDefaults.domain || row.domain,
        date: sharedDefaults.date || row.date,
        startDate: sharedDefaults.startDate || row.startDate,
        endDate: sharedDefaults.endDate || row.endDate,
        duration: sharedDefaults.duration || row.duration,
        regId:
          Number.isFinite(baseReg) && sharedDefaults.startingRegId.trim() !== ''
            ? String(baseReg + idx)
            : row.regId,
      }))
    )
    toast.success('Shared timeline & Reg IDs applied to all rows')
  }

  const parseCsvLines = (rawText) => {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)

    if (lines.length === 0) {
      toast.error('No candidate lines found to import.')
      return
    }

    const parsed = []
    lines.forEach((line, idx) => {
      const cols = line.split(',').map((c) => c.trim())
      // Skip header row if detected
      if (
        idx === 0 &&
        cols[0]?.toLowerCase().includes('name') &&
        cols[1]?.toLowerCase().includes('email')
      ) {
        return
      }
      if (!cols[0] && !cols[1]) return

      const base = createDefaultRow(idx + 1)
      parsed.push({
        ...base,
        candidateName: cols[0] || '',
        email: cols[1] || '',
        domain: cols[2] || sharedDefaults.domain,
        startDate: cols[3] || sharedDefaults.startDate,
        endDate: cols[4] || sharedDefaults.endDate,
        duration: cols[5] || sharedDefaults.duration,
        date: cols[6] || sharedDefaults.date,
        regId: cols[7] || String(Number(sharedDefaults.startingRegId || 1252025936) + idx),
      })
    })

    if (parsed.length === 0) {
      toast.error('Could not parse any recipient rows.')
      return
    }

    setRows(parsed)
    setPasteText('')
    setShowImport(false)
    toast.success(`Imported ${parsed.length} recipient${parsed.length > 1 ? 's' : ''}`)
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    parseCsvLines(text)
    e.target.value = ''
  }

  const downloadSampleCsv = () => {
    const sample = [
      'Name,Email,Domain,StartDate,EndDate,Duration,IssueDate,RegID',
      'S Sandeep Kumaar,sandeep@example.com,Data Analytics,4-5-2026,4-6-2026,1 month,02-5-2026,1252025936',
      'Aditya Sharma,aditya@example.com,Full Stack Development,15-5-2026,15-7-2026,2 months,10-5-2026,1252025937',
    ].join('\n')
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'altruisty_bulk_recipients_template.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const waitForStagingPaint = () =>
    new Promise((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTimeout(resolve, 140)
        })
      })
    })

  const generateStagingPdf = async (html2pdf, row) => {
    setStagingFields({
      candidateName: row.candidateName,
      domain: row.domain,
      date: row.date,
      startDate: row.startDate,
      endDate: row.endDate,
      duration: row.duration,
      regId: row.regId,
      regno: row.regId,
    })

    await waitForStagingPaint()

    const elementId =
      docType === 'offer' ? 'offer-letter-preview' : 'completion-certificate-preview'
    const element = stagingRef.current?.querySelector(`#${elementId}`)
    if (!element) {
      throw new Error('Staging PDF preview element did not mount.')
    }

    const opt = {
      margin: 0,
      filename: `${docType === 'offer' ? 'Offer_Letter' : 'Completion_Certificate'}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        scale: 2.5,
        useCORS: true,
        backgroundColor: '#ffffff',
        letterRendering: true,
        logging: false,
      },
      jsPDF: {
        unit: 'px',
        format: [794, 1123],
        orientation: 'portrait',
      },
    }

    return await html2pdf().set(opt).from(element).outputPdf('blob')
  }

  const dispatchBatch = async (onlyFailed = false) => {
    const targets = rows.filter((r) =>
      onlyFailed ? r.status === 'failed' : r.status !== 'sent'
    )

    if (targets.length === 0) {
      toast.error(
        onlyFailed ? 'No failed recipients to retry.' : 'All rows are already sent.'
      )
      return
    }

    const invalid = targets.find(
      (r) => !r.candidateName.trim() || !r.email.trim() || !r.email.includes('@')
    )
    if (invalid) {
      toast.error('Please enter a valid candidate name and email for every row.')
      return
    }

    if (
      quota?.daily &&
      !quota.daily.unlimited &&
      quota.daily.remaining !== null &&
      targets.length > quota.daily.remaining
    ) {
      toast.error(
        `Batch size (${targets.length}) exceeds today's remaining Resend quota (${quota.daily.remaining} left).`
      )
      return
    }

    try {
      setIsSending(true)
      setProgress({ current: 0, total: targets.length })
      const html2pdf = (await import('html2pdf.js')).default
      const batchId = `batch-${Date.now()}`

      let sentSuccessCount = 0
      let failedCount = 0

      for (let i = 0; i < targets.length; i++) {
        const row = targets[i]
        setProgress({ current: i + 1, total: targets.length })
        updateRow(row.id, 'status', 'generating')

        try {
          const pdfBlob = await generateStagingPdf(html2pdf, row)
          updateRow(row.id, 'status', 'sending')

          const formData = new FormData()
          formData.append(
            'pdf',
            pdfBlob,
            docType === 'offer' ? 'Offer-Letter.pdf' : 'Completion-Certificate.pdf'
          )
          formData.append('candidateEmail', row.email.trim())
          formData.append('candidateName', row.candidateName.trim())
          formData.append('documentType', docType)
          formData.append('domain', row.domain.trim())
          formData.append('regId', row.regId.trim())
          formData.append('batchId', batchId)

          const res = await fetch('/api/send-email', {
            method: 'POST',
            body: formData,
          })
          const data = await res.json()

          if (!res.ok || !data.success) {
            throw new Error(data.message || 'Email dispatch failed')
          }

          sentSuccessCount += 1
          setRows((prev) =>
            prev.map((r) =>
              r.id === row.id
                ? { ...r, status: 'sent', resendId: data.id || '', errorMessage: '' }
                : r
            )
          )
        } catch (err) {
          failedCount += 1
          setRows((prev) =>
            prev.map((r) =>
              r.id === row.id
                ? { ...r, status: 'failed', errorMessage: err.message || 'Failed' }
                : r
            )
          )
        }

        // Pace requests gently to stay well below Resend's 10 req/s limit
        if (i < targets.length - 1) {
          await new Promise((r) => setTimeout(r, 260))
        }
      }

      await fetchQuota()

      if (failedCount === 0) {
        toast.success(`All ${sentSuccessCount} emails dispatched via Resend!`)
        router.push('/sent-emails')
      } else {
        toast.error(
          `Batch finished: ${sentSuccessCount} sent, ${failedCount} failed.`
        )
      }
    } finally {
      setIsSending(false)
      setStagingFields(null)
    }
  }

  const pendingCount = rows.filter((r) => r.status !== 'sent').length
  const failedCount = rows.filter((r) => r.status === 'failed').length
  const sentCount = rows.filter((r) => r.status === 'sent').length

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
            <span className="hidden sm:inline-block text-xs font-bold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200/60 truncate">
              Multiple Dispatch
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100/80 hover:bg-slate-200/80 border border-slate-200/80 transition-colors"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
              <span className="hidden xs:inline">Studio</span>
            </Link>

            <SettingsMenu currentPath="/bulk-send" />
            <LogoutButton compact />
          </div>
        </div>
      </header>

      {/* ─── Main Content ─── */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
        {/* Top Hero + Live Quota Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
          <div className="lg:col-span-8 bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 card-elevation flex flex-col justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-blue-600">
                  Bulk Document Engine
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                  Send Multiple {docType === 'offer' ? 'Offer Letters' : 'Completion Certificates'}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Each recipient receives an individualized, verified PDF sent via{' '}
                  <strong className="text-slate-700">altruistyinnovation.com</strong> and logged to Neon DB.
                </p>
              </div>

              {/* Document Type Toggle */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80 shrink-0 self-start sm:self-center w-full sm:w-auto">
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() => setDocType('offer')}
                  className={`px-3 sm:px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    docType === 'offer'
                      ? 'bg-white text-blue-600 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Offer Letters
                </button>
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() => setDocType('completion')}
                  className={`px-3 sm:px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    docType === 'completion'
                      ? 'bg-white text-blue-600 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Certificates
                </button>
              </div>
            </div>

            {/* Action Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isSending}
                  onClick={addRow}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  Add Candidate
                </button>

                <button
                  type="button"
                  disabled={isSending}
                  onClick={() => setShowImport((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  CSV / Bulk Paste
                </button>

                <Link
                  href="/sent-emails"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/80 border border-indigo-200/70 transition-colors"
                >
                  View History
                </Link>
              </div>

              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <span>Total: {rows.length}</span>
                <span>·</span>
                <span className="text-emerald-600">Sent: {sentCount}</span>
                {failedCount > 0 && (
                  <>
                    <span>·</span>
                    <span className="text-red-600">Failed: {failedCount}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Live Resend Daily Quota Card */}
          <div className="lg:col-span-4 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 text-white rounded-2xl p-5 sm:p-6 shadow-lg flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse-dot" />
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-blue-200">
                  Resend Daily Quota
                </span>
              </div>
              <button
                type="button"
                onClick={fetchQuota}
                disabled={quotaLoading}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 transition-colors cursor-pointer"
              >
                {quotaLoading ? 'Syncing...' : 'Refresh'}
              </button>
            </div>

            {quota ? (
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-3xl sm:text-4xl font-extrabold">
                    {quota.daily.unlimited ? 'Unlimited' : quota.daily.remaining}
                  </span>
                  {!quota.daily.unlimited && (
                    <span className="text-xs text-slate-300 font-medium">
                      / {quota.daily.limit} left today
                    </span>
                  )}
                </div>
                {!quota.daily.unlimited && quota.daily.limit > 0 && (
                  <div className="mt-3 w-full h-2 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-blue-400 transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((quota.daily.remaining / quota.daily.limit) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                )}
                <p className="text-[11px] text-slate-300 mt-2.5">
                  {quota.configured
                    ? `Used today: ${quota.daily.used} · Resets daily at 00:00 UTC`
                    : 'Set RESEND_API_KEY in .env.local to enable live sending'}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-300">Loading live quota from Resend...</p>
            )}
          </div>
        </div>

        {/* Collapsible CSV / Bulk Paste Importer */}
        {showImport && (
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-blue-200/80 card-elevation space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Import Recipients via CSV or Paste
                </h2>
                <p className="text-xs text-slate-500">
                  Format: <code className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">Name, Email, Domain, StartDate, EndDate, Duration, IssueDate, RegID</code>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={downloadSampleCsv}
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  Download Sample CSV
                </button>
                <label className="text-xs font-bold px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 cursor-pointer">
                  Upload .CSV File
                  <input
                    type="file"
                    accept=".csv,text/csv,text/plain"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`S Sandeep Kumaar, sandeep@example.com, Data Analytics, 4-5-2026, 4-6-2026, 1 month, 02-5-2026, 1252025936\nPriyanka Rao, priyanka@example.com, AI & Research, 01-6-2026, 01-9-2026, 3 months, 25-5-2026, 1252025937`}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs sm:text-sm font-mono text-slate-800 outline-none focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImport(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => parseCsvLines(pasteText)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
              >
                Import Rows
              </button>
            </div>
          </div>
        )}

        {/* Shared Defaults Bar */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 card-elevation">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Shared Batch Defaults
              </h2>
              <p className="text-[11px] text-slate-400">
                Quickly fill Domain, Dates, Duration &amp; sequential Reg IDs across all candidates
              </p>
            </div>
            <button
              type="button"
              disabled={isSending}
              onClick={applySharedToAll}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-800 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 hover:border-blue-200 transition-colors cursor-pointer self-start sm:self-auto disabled:opacity-50"
            >
              Apply to All Rows
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Domain</label>
              <input
                type="text"
                value={sharedDefaults.domain}
                onChange={(e) => setSharedDefaults((p) => ({ ...p, domain: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-medium outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Issue Date</label>
              <input
                type="text"
                value={sharedDefaults.date}
                onChange={(e) => setSharedDefaults((p) => ({ ...p, date: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-medium outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Start Date</label>
              <input
                type="text"
                value={sharedDefaults.startDate}
                onChange={(e) => setSharedDefaults((p) => ({ ...p, startDate: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-medium outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>
            {docType === 'completion' && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">End Date</label>
                <input
                  type="text"
                  value={sharedDefaults.endDate}
                  onChange={(e) => setSharedDefaults((p) => ({ ...p, endDate: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-medium outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>
            )}
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Duration</label>
              <input
                type="text"
                value={sharedDefaults.duration}
                onChange={(e) => setSharedDefaults((p) => ({ ...p, duration: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-medium outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Start Reg ID</label>
              <input
                type="text"
                value={sharedDefaults.startingRegId}
                onChange={(e) =>
                  setSharedDefaults((p) => ({ ...p, startingRegId: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-mono font-semibold outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Recipient Cards List (Clean & Mobile Responsive) */}
        <div className="space-y-3">
          {rows.map((row, index) => {
            const statusConfig = {
              pending: { label: 'Ready', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
              generating: { label: 'Rendering PDF...', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
              sending: { label: 'Sending...', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
              sent: { label: 'Sent ✓', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
              failed: { label: 'Failed', cls: 'bg-red-50 text-red-700 border-red-200' },
            }[row.status]

            return (
              <div
                key={row.id}
                className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all card-elevation ${
                  row.status === 'sent'
                    ? 'border-emerald-200/90 bg-emerald-50/10'
                    : row.status === 'failed'
                    ? 'border-red-200/90'
                    : 'border-slate-200/80'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-slate-900 text-white font-mono text-xs font-bold flex items-center justify-center">
                      {index + 1}
                    </span>
                    <span className="text-sm font-bold text-slate-900 truncate max-w-[180px] sm:max-w-none">
                      {row.candidateName || 'New Recipient'}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusConfig.cls}`}
                    >
                      {statusConfig.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewRow(row)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/70 transition-colors cursor-pointer"
                    >
                      Preview A4
                    </button>
                    <button
                      type="button"
                      disabled={isSending}
                      onClick={() => removeRow(row.id)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-red-600 hover:bg-red-50 border border-slate-200/80 transition-colors cursor-pointer disabled:opacity-40"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Candidate Name <span className="text-blue-500">*</span>
                    </label>
                    <input
                      type="text"
                      disabled={isSending || row.status === 'sent'}
                      value={row.candidateName}
                      onChange={(e) => updateRow(row.id, 'candidateName', e.target.value)}
                      placeholder="Full Name"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-medium outline-none focus:border-blue-600 focus:bg-white disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Recipient Email <span className="text-blue-500">*</span>
                    </label>
                    <input
                      type="email"
                      disabled={isSending || row.status === 'sent'}
                      value={row.email}
                      onChange={(e) => updateRow(row.id, 'email', e.target.value)}
                      placeholder="candidate@gmail.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-medium outline-none focus:border-blue-600 focus:bg-white disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Domain
                    </label>
                    <input
                      type="text"
                      disabled={isSending || row.status === 'sent'}
                      value={row.domain}
                      onChange={(e) => updateRow(row.id, 'domain', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-medium outline-none focus:border-blue-600 focus:bg-white disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Registration ID
                    </label>
                    <input
                      type="text"
                      disabled={isSending || row.status === 'sent'}
                      value={row.regId}
                      onChange={(e) => updateRow(row.id, 'regId', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-mono font-semibold outline-none focus:border-blue-600 focus:bg-white disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Issue Date
                    </label>
                    <input
                      type="text"
                      disabled={isSending || row.status === 'sent'}
                      value={row.date}
                      onChange={(e) => updateRow(row.id, 'date', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-medium outline-none focus:border-blue-600 focus:bg-white disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Start Date
                    </label>
                    <input
                      type="text"
                      disabled={isSending || row.status === 'sent'}
                      value={row.startDate}
                      onChange={(e) => updateRow(row.id, 'startDate', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-medium outline-none focus:border-blue-600 focus:bg-white disabled:opacity-60"
                    />
                  </div>

                  {docType === 'completion' && (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        End Date
                      </label>
                      <input
                        type="text"
                        disabled={isSending || row.status === 'sent'}
                        value={row.endDate}
                        onChange={(e) => updateRow(row.id, 'endDate', e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-medium outline-none focus:border-blue-600 focus:bg-white disabled:opacity-60"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Duration
                    </label>
                    <input
                      type="text"
                      disabled={isSending || row.status === 'sent'}
                      value={row.duration}
                      onChange={(e) => updateRow(row.id, 'duration', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-medium outline-none focus:border-blue-600 focus:bg-white disabled:opacity-60"
                    />
                  </div>
                </div>

                {row.errorMessage && (
                  <p className="mt-2.5 text-xs font-medium text-red-600 bg-red-50 px-3 py-2 rounded-xl border border-red-200/70">
                    Error: {row.errorMessage}
                  </p>
                )}
              </div>
            )
          })}
        </div>

        {/* Sticky Bottom Dispatch Bar */}
        <div className="sticky bottom-3 z-20 bg-white/95 backdrop-blur-xl rounded-2xl p-3.5 sm:p-4 border border-slate-200 shadow-[0_14px_40px_-10px_rgba(15,23,42,0.18)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm font-medium text-slate-600">
            {isSending ? (
              <span className="font-bold text-blue-700">
                Processing {progress.current} of {progress.total} documents...
              </span>
            ) : (
              <span>
                <strong className="text-slate-900">{pendingCount}</strong> pending dispatch ·{' '}
                <strong className="text-emerald-600">{sentCount}</strong> completed
              </span>
            )}
          </div>

          <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2">
            {failedCount > 0 && !isSending && (
              <button
                type="button"
                onClick={() => dispatchBatch(true)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors cursor-pointer"
              >
                Retry {failedCount} Failed
              </button>
            )}
            <button
              type="button"
              disabled={isSending || pendingCount === 0}
              onClick={() => dispatchBatch(false)}
              className="btn-glint px-5 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSending ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  <span>Dispatching Batch...</span>
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                  <span>
                    Send {pendingCount} {docType === 'offer' ? 'Offer Letter' : 'Certificate'}
                    {pendingCount === 1 ? '' : 's'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </main>

      {/* Off-Screen Fixed Staging Container for Crisp 794×1123 PDF Generation */}
      <div
        ref={stagingRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-9999px',
          top: 0,
          width: '794px',
          height: '1123px',
          pointerEvents: 'none',
          opacity: 1,
          zIndex: -1,
        }}
      >
        {stagingFields &&
          (docType === 'offer' ? (
            <OfferPreview fields={stagingFields} />
          ) : (
            <CompletionPreview fields={stagingFields} />
          ))}
      </div>

      {/* Quick Preview Modal */}
      {previewRow && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => setPreviewRow(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 truncate">
                  {previewRow.candidateName || 'Candidate'} — A4 Preview
                </h3>
                <p className="text-[11px] text-slate-500 truncate">{previewRow.email || 'No email set'}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRow(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="p-4 bg-canvas-grid overflow-auto flex justify-center">
              <div className="origin-top scale-[0.42] sm:scale-[0.62] md:scale-[0.75] h-[480px] sm:h-[710px] md:h-[850px]">
                {docType === 'offer' ? (
                  <OfferPreview
                    fields={{
                      candidateName: previewRow.candidateName,
                      domain: previewRow.domain,
                      startDate: previewRow.startDate,
                      duration: previewRow.duration,
                      date: previewRow.date,
                      regId: previewRow.regId,
                    }}
                  />
                ) : (
                  <CompletionPreview
                    fields={{
                      candidateName: previewRow.candidateName,
                      domain: previewRow.domain,
                      startDate: previewRow.startDate,
                      endDate: previewRow.endDate,
                      date: previewRow.date,
                      duration: previewRow.duration,
                      regno: previewRow.regId,
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

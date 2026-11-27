'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'

export default function CompletionDownloadButton({
  candidateName = 'Candidate',
  domain = '',
  regId = '',
}) {
  const router = useRouter()
  const [showModal, setShowModal] = useState(false)
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (showModal) {
      const prev = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = prev
      }
    }
  }, [showModal])

  useEffect(() => {
    if (!showModal) return
    const onKey = (e) => {
      if (e.key === 'Escape' && !loading) setShowModal(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showModal, loading])

  const handleGenerate = async () => {
    if (!email || !email.includes('@')) {
      toast.error('Please enter a valid recipient email address')
      return
    }

    const element = document.getElementById('completion-certificate-preview')
    if (!element) {
      toast.error('Preview not found')
      return
    }

    const scaler = element.closest('[data-preview-scaler]')
    const prevTransform = scaler?.style.transform
    const prevOrigin = scaler?.style.transformOrigin

    try {
      setLoading(true)

      // Temporarily remove scale so html2canvas captures at true 794×1123
      if (scaler) {
        scaler.style.transform = 'none'
        scaler.style.transformOrigin = 'top left'
        void element.offsetHeight
      }

      const html2pdf = (await import('html2pdf.js')).default

      const opt = {
        margin: 0,
        filename: 'Completion_Certificate.pdf',
        image: { type: 'jpeg', quality: 1 },
        html2canvas: {
          scale: 3,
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

      const pdfBlob = await html2pdf().set(opt).from(element).outputPdf('blob')

      const formData = new FormData()
      formData.append('pdf', pdfBlob, 'Completion-Certificate.pdf')
      formData.append('candidateEmail', email)
      formData.append('candidateName', candidateName)
      formData.append('documentType', 'completion')
      if (domain) formData.append('domain', domain)
      if (regId) formData.append('regId', regId)

      const response = await fetch('/api/send-email', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!data.success) {
        toast.error(data.message || 'Email dispatch failed')
        return
      }

      // Download only after successful email
      const url = URL.createObjectURL(pdfBlob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Completion_Certificate_${candidateName.replace(/\s+/g, '_')}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast.success('Completion certificate dispatched and downloaded successfully!')
      setShowModal(false)
      setEmail('')
      setTimeout(() => router.push('/sent-emails'), 250)
    } catch (err) {
      console.error(err)
      toast.error('Failed to process certificate generation')
    } finally {
      if (scaler) {
        scaler.style.transform = prevTransform || ''
        scaler.style.transformOrigin = prevOrigin || ''
      }
      setLoading(false)
    }
  }

  const modalContent = showModal ? (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md"
      style={{ animation: 'fadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)' }}
      onClick={() => !loading && setShowModal(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-[calc(100vw-2rem)] max-w-md max-h-[92vh] overflow-y-auto bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-7 flex flex-col gap-5 sm:gap-6 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.25)] text-slate-900"
        style={{ animation: 'popIn 0.25s cubic-bezier(0.16, 1, 0.3, 1)' }}
      >
        {/* Company Brand Banner */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <img
            src="/Altruisty-logo.png"
            alt="Altruisty Innovation"
            className="h-6 sm:h-7 w-auto object-contain"
          />
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60 uppercase tracking-wider">
            Verified Certificate
          </span>
        </div>

        {/* Modal Title */}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/25 ring-2 ring-indigo-50">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="8" r="6" />
              <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
              Dispatch Certificate
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Generates high-resolution PDF and delivers directly to candidate.
            </p>
          </div>
        </div>

        {/* Candidate Context Pill */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium">Candidate:</span>
            <strong className="text-slate-800 font-semibold">{candidateName || 'Candidate'}</strong>
          </div>
          <span className="text-slate-400 font-mono text-[11px]">Format: A4 PDF</span>
        </div>

        {/* Recipient Email Input */}
        <div className="space-y-1.5">
          <label
            htmlFor="completion-email"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700"
          >
            Candidate Email Address <span className="text-blue-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </div>
            <input
              id="completion-email"
              type="email"
              placeholder="candidate@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !loading) handleGenerate()
              }}
              autoFocus
              className="w-full h-11 pl-10 pr-4 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-all duration-200 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-500/10 font-medium"
            />
          </div>
          <p className="text-[11px] text-slate-400 pl-0.5">
            Document includes serial registry ID for HR verification.
          </p>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowModal(false)}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200/80 hover:text-slate-900 transition-colors disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="btn-glint inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 shadow-md shadow-indigo-500/25 hover:shadow-lg hover:shadow-indigo-500/35 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 disabled:opacity-60 cursor-pointer min-w-[140px]"
          >
            {loading ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                <span>Generating...</span>
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
                <span>Send Certificate</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  ) : null

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        aria-label="Send Completion Certificate"
        className="btn-glint inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-[13px] font-bold text-white rounded-xl cursor-pointer whitespace-nowrap tracking-wide bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 border border-indigo-400/25 shadow-[0_2px_10px_rgba(79,70,229,0.28)] hover:shadow-[0_4px_18px_rgba(79,70,229,0.40)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 group shrink-0"
      >
        <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-white/15 flex items-center justify-center group-hover:scale-105 transition-transform duration-200 shrink-0">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="sm:w-[13px] sm:h-[13px]">
            <circle cx="12" cy="8" r="6" />
            <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
          </svg>
        </span>
        <span className="font-semibold hidden xs:inline sm:inline">Send Certificate</span>
        <span className="font-semibold xs:hidden sm:hidden">Send</span>
      </button>

      {showModal && typeof document !== 'undefined' && createPortal(modalContent, document.body)}
    </>
  )
}
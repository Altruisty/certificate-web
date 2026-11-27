'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import OfferForm from '@/components/OfferForm'
import OfferPreview from '@/components/OfferPreview'
import DownloadButton from '@/components/DownloadButton'
import CompletionForm from '@/components/CompletionForm'
import CompletionPreview from '@/components/CompletionPreview'
import CompletionDownloadButton from '@/components/CompletionDownloadButton'
import SettingsMenu, { LogoutButton } from '@/components/SettingsMenu'

const DEFAULT_OFFER_FIELDS = {
  candidateName: 'S Sandeep Kumaar',
  domain: 'Data Analytics',
  date: '02-5-2026',
  startDate: '4-5-2026',
  duration: '1 month',
  hrName: 'Bhavithra A N',
  regId: '1252025936',
  email: 'altruistybusiness@gmail.com',
  phone: '8667839838',
}

const DEFAULT_COMPLETION_FIELDS = {
  candidateName: 'S Sandeep Kumaar',
  domain: 'Data Analytics',
  startDate: '4-5-2026',
  endDate: '4-6-2026',
  date: '02-5-2026',
  duration: '1 month',
  regno: '1252025936',
}

const DEMO_PRESETS = [
  {
    name: 'Data Analytics',
    candidate: 'S Sandeep Kumaar',
    domain: 'Data Analytics',
    duration: '1 month',
    startDate: '4-5-2026',
    endDate: '4-6-2026',
    date: '02-5-2026',
    regId: '1252025936',
  },
  {
    name: 'Full Stack Dev',
    candidate: 'Aditya Sharma',
    domain: 'Full Stack Development',
    duration: '2 months',
    startDate: '15-5-2026',
    endDate: '15-7-2026',
    date: '10-5-2026',
    regId: '1252025988',
  },
  {
    name: 'AI & Research',
    candidate: 'Priyanka Rao',
    domain: 'Artificial Intelligence',
    duration: '3 months',
    startDate: '01-6-2026',
    endDate: '01-9-2026',
    date: '25-5-2026',
    regId: '1252026104',
  },
]

const BASE_WIDTH = 794
const BASE_HEIGHT = 1123

const TABS = [
  {
    id: 'offer',
    label: 'Offer Letter',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
  },
  {
    id: 'completion',
    label: 'Completion Certificate',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="6" />
        <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
      </svg>
    ),
  },
]

export default function App() {
  const [activeView, setActiveView] = useState('offer')
  const [mobileTab, setMobileTab] = useState('form') // 'form' | 'preview'
  const [offerFields, setOfferFields] = useState(DEFAULT_OFFER_FIELDS)
  const [completionFields, setCompletionFields] = useState(DEFAULT_COMPLETION_FIELDS)
  const [scale, setScale] = useState(0.85)
  const [isAutoFit, setIsAutoFit] = useState(true)

  const offerPreviewRef = useRef(null)
  const completionPreviewRef = useRef(null)
  const containerRef = useRef(null)

  const isOffer = activeView === 'offer'

  const handleOfferChange = (name, value) =>
    setOfferFields((prev) => ({ ...prev, [name]: value }))

  const handleCompletionChange = (name, value) =>
    setCompletionFields((prev) => ({ ...prev, [name]: value }))

  // Calculate auto-fit scale based on available container dimensions
  const updateAutoFitScale = useCallback(() => {
    if (!containerRef.current) return
    const isMobile = window.innerWidth < 640
    const padding = isMobile ? 24 : 48
    const availableWidth = containerRef.current.clientWidth - padding
    if (availableWidth > 0) {
      const fitScale = Math.min(Math.max(availableWidth / BASE_WIDTH, 0.25), 1.05)
      setScale(Number(fitScale.toFixed(3)))
    }
  }, [])

  useEffect(() => {
    if (isAutoFit) {
      updateAutoFitScale()
      const timer = setTimeout(updateAutoFitScale, 100)
      window.addEventListener('resize', updateAutoFitScale)
      return () => {
        clearTimeout(timer)
        window.removeEventListener('resize', updateAutoFitScale)
      }
    }
  }, [activeView, mobileTab, isAutoFit, updateAutoFitScale])

  const handleZoomIn = () => {
    setIsAutoFit(false)
    setScale((prev) => Math.min(Number((prev + 0.08).toFixed(2)), 1.3))
  }

  const handleZoomOut = () => {
    setIsAutoFit(false)
    setScale((prev) => Math.max(Number((prev - 0.08).toFixed(2)), 0.25))
  }

  const handleResetZoom = () => {
    setIsAutoFit(true)
    updateAutoFitScale()
  }

  const handleActualSize = () => {
    setIsAutoFit(false)
    setScale(1)
  }

  const applyPreset = (preset) => {
    if (isOffer) {
      setOfferFields((prev) => ({
        ...prev,
        candidateName: preset.candidate,
        domain: preset.domain,
        startDate: preset.startDate,
        duration: preset.duration,
        date: preset.date,
        regId: preset.regId,
      }))
    } else {
      setCompletionFields((prev) => ({
        ...prev,
        candidateName: preset.candidate,
        domain: preset.domain,
        startDate: preset.startDate,
        endDate: preset.endDate,
        duration: preset.duration,
        date: preset.date,
        regno: preset.regId,
      }))
    }
  }

  return (
    <div className="min-h-screen bg-ambient-light text-slate-900 flex flex-col font-sans w-full max-w-full overflow-x-hidden">
      
      {/* ─── Header / Navigation Bar ─── */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl shadow-xs">
        <div className="max-w-[1720px] mx-auto w-full px-3 sm:px-6 lg:px-8 py-2.5">
          
          {/* Main Top Row */}
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            
            {/* Brand with Official Altruisty Logo */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <div className="flex items-center py-0.5">
                <img
                  src="/Altruisty-logo.png"
                  alt="Altruisty Innovation Pvt Ltd"
                  className="h-9 sm:h-12 w-auto max-w-[115px] sm:max-w-[190px] object-contain select-none"
                />
              </div>
              <span className="text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/50 uppercase tracking-wider hidden xs:inline-block">
                STUDIO
              </span>
            </div>

            {/* Desktop Center: Document Tabs */}
            <nav className="hidden lg:flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100/90 border border-slate-200/70 shadow-inner">
              {TABS.map((tab) => {
                const isActive = activeView === tab.id
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveView(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                      isActive
                        ? 'bg-white text-blue-600 shadow-[0_2px_8px_rgba(15,23,42,0.08)] ring-1 ring-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    <span className={isActive ? 'text-blue-600' : 'text-slate-400'}>
                      {tab.icon}
                    </span>
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </nav>

            {/* Right Action Bar */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <div className="hidden xl:flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-dot" />
                <span>Realtime Sync</span>
              </div>

              {isOffer ? (
                <DownloadButton
                  candidateName={offerFields.candidateName}
                  domain={offerFields.domain}
                  regId={offerFields.regId}
                />
              ) : (
                <CompletionDownloadButton
                  candidateName={completionFields.candidateName}
                  domain={completionFields.domain}
                  regId={completionFields.regno}
                />
              )}

              <SettingsMenu currentPath="/" />
              <LogoutButton compact />
            </div>
          </div>

          {/* Mobile Row 2: Document Type Switcher (Offer Letter / Completion Certificate) */}
          <div className="lg:hidden mt-2.5 pt-2.5 border-t border-slate-100 flex items-center gap-2">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100/90 border border-slate-200/70 flex-1">
              {TABS.map((tab) => {
                const isActive = activeView === tab.id
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveView(tab.id)}
                    className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer truncate ${
                      isActive
                        ? 'bg-white text-blue-600 shadow-xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className={isActive ? 'text-blue-600' : 'text-slate-400'}>
                      {tab.icon}
                    </span>
                    <span className="truncate">{tab.id === 'offer' ? 'Offer Letter' : 'Certificate'}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Mobile Row 3: Editor / Preview Mode Tabs (Only visible on mobile/tablet) */}
          <div className="lg:hidden mt-2 flex items-center justify-center">
            <div className="inline-flex items-center p-0.5 rounded-xl bg-blue-50/70 border border-blue-200/60 w-full">
              <button
                type="button"
                onClick={() => setMobileTab('form')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  mobileTab === 'form'
                    ? 'bg-white text-blue-700 shadow-xs border border-blue-200/50'
                    : 'text-slate-600 hover:text-blue-800'
                }`}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
                <span>Edit Fields</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileTab('preview')
                  setTimeout(updateAutoFitScale, 50)
                }}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  mobileTab === 'preview'
                    ? 'bg-white text-blue-700 shadow-xs border border-blue-200/50'
                    : 'text-slate-600 hover:text-blue-800'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-dot" />
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <span>Live Preview</span>
              </button>
            </div>
          </div>

        </div>
      </header>

      {/* ─── Main Responsive Dashboard Layout ─── */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-[430px_1fr] max-w-[1720px] w-full mx-auto min-w-0">
        
        {/* ─── Form Sidebar Panel ─── */}
        <aside
          className={`no-print border-b lg:border-b-0 lg:border-r border-slate-200/80 bg-white/70 backdrop-blur-sm p-4 sm:p-6 lg:p-7 flex flex-col max-h-none lg:max-h-[calc(100vh-65px)] lg:sticky lg:top-[65px] overflow-y-auto w-full min-w-0 ${
            mobileTab === 'form' ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Header inside Form Sidebar */}
          <div className="mb-5 sm:mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
                  {isOffer ? 'Offer Letter Data' : 'Certificate Data'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dynamic fields map live to the template canvas
                </p>
              </div>

              {/* Reset to Default Button */}
              <button
                type="button"
                onClick={() => {
                  if (isOffer) setOfferFields(DEFAULT_OFFER_FIELDS)
                  else setCompletionFields(DEFAULT_COMPLETION_FIELDS)
                }}
                className="text-xs font-semibold px-2.5 py-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all cursor-pointer"
                title="Reset to default fields"
              >
                Reset
              </button>
            </div>

            {/* Quick Preset Pickers */}
            <div className="mt-4 pt-3.5 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Load Preset Sample:
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {DEMO_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="px-2 py-1.5 rounded-lg text-[10.5px] sm:text-[11px] font-semibold text-slate-600 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200/80 hover:border-blue-200 transition-all text-center truncate cursor-pointer"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Form Component */}
          {isOffer ? (
            <OfferForm fields={offerFields} onChange={handleOfferChange} />
          ) : (
            <CompletionForm
              fields={completionFields}
              onChange={handleCompletionChange}
            />
          )}

          {/* Mobile Quick Action to View Document */}
          <div className="lg:hidden mt-6 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => {
                setMobileTab('preview')
                setTimeout(updateAutoFitScale, 50)
              }}
              className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>View Live A4 Preview</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </button>
          </div>
        </aside>

        {/* ─── Document Preview Workspace ─── */}
        <section
          ref={containerRef}
          className={`p-3 sm:p-6 lg:p-8 flex flex-col items-center w-full min-w-0 bg-canvas-grid overflow-x-hidden min-h-[calc(100vh-130px)] lg:min-h-[calc(100vh-65px)] ${
            mobileTab === 'preview' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Canvas Top Toolbar */}
          <div className="no-print w-full max-w-[850px] flex flex-wrap items-center justify-between gap-2.5 p-2.5 sm:px-4 sm:py-2.5 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-[0_2px_12px_rgba(15,23,42,0.04)] mb-4 sm:mb-6">
            
            {/* Left: Document details badge */}
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-slate-800 truncate max-w-[150px] sm:max-w-none">
                  {isOffer
                    ? `Altruisty_Offer_${(offerFields.candidateName || 'Candidate').replace(/\s+/g, '_')}.pdf`
                    : `Altruisty_Cert_${(completionFields.candidateName || 'Candidate').replace(/\s+/g, '_')}.pdf`}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">
                  A4 Standard · 794 × 1123 px
                </span>
              </div>
            </div>

            {/* Right: Zoom Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="flex items-center rounded-xl bg-slate-100/90 border border-slate-200/80 p-0.5">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  title="Zoom Out"
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </button>

                <span className="text-[11px] sm:text-xs font-mono font-bold text-slate-700 px-1.5 sm:px-2 min-w-[38px] text-center select-none">
                  {Math.round(scale * 100)}%
                </span>

                <button
                  type="button"
                  onClick={handleZoomIn}
                  title="Zoom In"
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </button>
              </div>

              {/* Auto-Fit Button */}
              <button
                type="button"
                onClick={handleResetZoom}
                className={`px-2.5 py-1 sm:py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isAutoFit
                    ? 'bg-blue-50 text-blue-700 border border-blue-200 font-bold'
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80 hover:bg-slate-50'
                }`}
              >
                Fit
              </button>

              {/* 100% Size Button */}
              <button
                type="button"
                onClick={handleActualSize}
                className={`px-2.5 py-1 sm:py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer hidden sm:block ${
                  !isAutoFit && scale === 1
                    ? 'bg-blue-50 text-blue-700 border border-blue-200 font-bold'
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80 hover:bg-slate-50'
                }`}
              >
                100%
              </button>

              {/* Mobile back to form button */}
              <button
                type="button"
                onClick={() => setMobileTab('form')}
                className="lg:hidden px-2.5 py-1 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 cursor-pointer"
              >
                Edit
              </button>
            </div>
          </div>

          {/* Document Sheet Display Frame: Exactly sized container */}
          <div
            className="w-full flex justify-center items-start overflow-hidden transition-all duration-300 py-1"
            style={{
              minHeight: `${Math.round(BASE_HEIGHT * scale)}px`,
            }}
          >
            <div
              className="paper-shadow rounded-sm transition-all duration-200 relative overflow-hidden"
              style={{
                width: `${Math.round(BASE_WIDTH * scale)}px`,
                height: `${Math.round(BASE_HEIGHT * scale)}px`,
                flexShrink: 0,
              }}
            >
              <div
                data-preview-scaler
                style={{
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                  width: `${BASE_WIDTH}px`,
                  height: `${BASE_HEIGHT}px`,
                  position: 'absolute',
                  top: 0,
                  left: 0,
                }}
              >
                {isOffer ? (
                  <OfferPreview ref={offerPreviewRef} fields={offerFields} />
                ) : (
                  <CompletionPreview
                    ref={completionPreviewRef}
                    fields={completionFields}
                  />
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
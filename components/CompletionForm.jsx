'use client'

const DOMAIN_SUGGESTIONS = [
  'Data Analytics',
  'Full Stack Development',
  'Artificial Intelligence',
  'UI/UX Design',
  'Cloud Architecture',
]

export default function CompletionForm({ fields, onChange }) {
  return (
    <div className="flex-1 flex flex-col gap-4 sm:gap-5 w-full max-w-full">
      {/* ─── Card 1: Candidate Identity ─── */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_6px_18px_-4px_rgba(15,23,42,0.05)] transition-all">
        <div className="flex items-center justify-between pb-3 mb-3 sm:pb-3.5 sm:mb-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center ring-1 ring-blue-500/10 shrink-0">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Candidate Profile
              </h3>
              <p className="text-[11px] text-slate-400">Recipient personal & domain details</p>
            </div>
          </div>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/60">
            Step 1
          </span>
        </div>

        <div className="space-y-3.5">
          {/* Candidate Name */}
          <div>
            <label
              htmlFor="candidateName"
              className="block text-[12.5px] font-semibold text-slate-700 mb-1.5"
            >
              Candidate Name <span className="text-blue-500">*</span>
            </label>
            <input
              id="candidateName"
              type="text"
              value={fields.candidateName || ''}
              onChange={(e) => onChange('candidateName', e.target.value)}
              placeholder="e.g. S Sandeep Kumaar"
              spellCheck={false}
              autoComplete="off"
              className="w-full bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 text-base sm:text-sm px-3.5 py-2.5 outline-none transition-all duration-200 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-500/10 hover:border-slate-300 font-medium placeholder:text-slate-400 placeholder:font-normal"
            />
          </div>

          {/* Domain / Role */}
          <div>
            <label
              htmlFor="domain"
              className="block text-[12.5px] font-semibold text-slate-700 mb-1.5"
            >
              Domain / Specialization <span className="text-blue-500">*</span>
            </label>
            <input
              id="domain"
              type="text"
              value={fields.domain || ''}
              onChange={(e) => onChange('domain', e.target.value)}
              placeholder="e.g. Data Analytics"
              spellCheck={false}
              autoComplete="off"
              className="w-full bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 text-base sm:text-sm px-3.5 py-2.5 outline-none transition-all duration-200 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-500/10 hover:border-slate-300 font-medium placeholder:text-slate-400 placeholder:font-normal"
            />

            {/* Quick Suggestions Chips */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="text-[11px] text-slate-400 font-medium mr-0.5">Quick:</span>
              {DOMAIN_SUGGESTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => onChange('domain', item)}
                  className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all duration-150 cursor-pointer ${
                    fields.domain === item
                      ? 'bg-blue-50 text-blue-700 border-blue-200 font-medium shadow-xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100 hover:text-slate-800'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ─── Card 2: Dates & Duration ─── */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_6px_18px_-4px_rgba(15,23,42,0.05)] transition-all">
        <div className="flex items-center justify-between pb-3 mb-3 sm:pb-3.5 sm:mb-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center ring-1 ring-indigo-500/10 shrink-0">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Internship Period
              </h3>
              <p className="text-[11px] text-slate-400">Tenure start, completion & certificate date</p>
            </div>
          </div>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/60">
            Step 2
          </span>
        </div>

        <div className="space-y-3.5">
          {/* Certificate Issue Date */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="date"
                className="text-[12.5px] font-semibold text-slate-700"
              >
                Certificate Issue Date
              </label>
              <span className="text-[10px] text-slate-400 font-mono">DD-MM-YY</span>
            </div>
            <input
              id="date"
              type="text"
              value={fields.date || ''}
              onChange={(e) => onChange('date', e.target.value)}
              placeholder="02-5-2026"
              spellCheck={false}
              autoComplete="off"
              className="w-full bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 text-base sm:text-sm px-3.5 py-2.5 outline-none transition-all duration-200 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-500/10 hover:border-slate-300 font-medium placeholder:text-slate-400 placeholder:font-normal"
            />
          </div>

          {/* Start Date & End Date Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="startDate"
                  className="text-[12.5px] font-semibold text-slate-700"
                >
                  Start Date
                </label>
                <span className="text-[10px] text-slate-400 font-mono">DD-M-YY</span>
              </div>
              <input
                id="startDate"
                type="text"
                value={fields.startDate || ''}
                onChange={(e) => onChange('startDate', e.target.value)}
                placeholder="4-5-2026"
                spellCheck={false}
                autoComplete="off"
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 text-base sm:text-sm px-3.5 py-2.5 outline-none transition-all duration-200 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-500/10 hover:border-slate-300 font-medium placeholder:text-slate-400 placeholder:font-normal"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="endDate"
                  className="text-[12.5px] font-semibold text-slate-700"
                >
                  End Date
                </label>
                <span className="text-[10px] text-slate-400 font-mono">DD-M-YY</span>
              </div>
              <input
                id="endDate"
                type="text"
                value={fields.endDate || ''}
                onChange={(e) => onChange('endDate', e.target.value)}
                placeholder="4-6-2026"
                spellCheck={false}
                autoComplete="off"
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 text-base sm:text-sm px-3.5 py-2.5 outline-none transition-all duration-200 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-500/10 hover:border-slate-300 font-medium placeholder:text-slate-400 placeholder:font-normal"
              />
            </div>
          </div>

          {/* Duration */}
          <div>
            <label
              htmlFor="duration"
              className="block text-[12.5px] font-semibold text-slate-700 mb-1.5"
            >
              Duration of Internship
            </label>
            <input
              id="duration"
              type="text"
              value={fields.duration || ''}
              onChange={(e) => onChange('duration', e.target.value)}
              placeholder="1 month"
              spellCheck={false}
              autoComplete="off"
              className="w-full bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 text-base sm:text-sm px-3.5 py-2.5 outline-none transition-all duration-200 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-500/10 hover:border-slate-300 font-medium placeholder:text-slate-400 placeholder:font-normal"
            />
          </div>
        </div>
      </div>

      {/* ─── Card 3: Verification Credentials ─── */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_6px_18px_-4px_rgba(15,23,42,0.05)] transition-all">
        <div className="flex items-center justify-between pb-3 mb-3 sm:pb-3.5 sm:mb-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center ring-1 ring-emerald-500/10 shrink-0">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Official Registration
              </h3>
              <p className="text-[11px] text-slate-400">Verification registration code</p>
            </div>
          </div>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/60">
            Step 3
          </span>
        </div>

        <div>
          <label
            htmlFor="regno"
            className="block text-[12.5px] font-semibold text-slate-700 mb-1.5"
          >
            Registration Number / ID <span className="text-blue-500">*</span>
          </label>
          <input
            id="regno"
            type="text"
            value={fields.regno || ''}
            onChange={(e) => onChange('regno', e.target.value)}
            placeholder="e.g. 1252025936"
            spellCheck={false}
            autoComplete="off"
            className="w-full bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 font-mono text-base sm:text-sm px-3.5 py-2.5 outline-none transition-all duration-200 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-500/10 hover:border-slate-300 font-semibold tracking-wide placeholder:text-slate-400 placeholder:font-normal"
          />
        </div>
      </div>

      {/* ─── Realtime Sync Status Note ─── */}
      <div className="flex items-center gap-2.5 p-3 sm:p-3.5 rounded-xl bg-blue-50/60 border border-blue-100/80 text-blue-900/80 text-xs">
        <div className="w-2 h-2 rounded-full bg-blue-600 shrink-0 animate-pulse-dot" />
        <span className="leading-relaxed">
          <strong className="font-semibold text-blue-900">Instant Preview Active:</strong> Certificate text scales and aligns dynamically on the high-res canvas.
        </span>
      </div>
    </div>
  )
}
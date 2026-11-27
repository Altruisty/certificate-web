'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import toast from 'react-hot-toast'

export default function LoginForm({ defaultUsername }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [username, setUsername] = useState(defaultUsername || '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [focusedField, setFocusedField] = useState(null)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [shake, setShake] = useState(false)

  const isDefaultAutofilled =
    username.trim().toLowerCase() === (defaultUsername || '').trim().toLowerCase()

  const triggerShake = (message) => {
    setErrorMsg(message)
    setShake(false)
    requestAnimationFrame(() => setShake(true))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')

    if (!username.trim() || !password) {
      triggerShake('Please enter both username and password.')
      return
    }

    try {
      setLoading(true)
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      })

      const data = await res.json()

      if (!res.ok || !data.success) {
        triggerShake(data.message || 'Invalid credentials.')
        toast.error(data.message || 'Sign-in failed')
        return
      }

      toast.success('Welcome back to Altruisty Studio!')
      const nextPath = searchParams.get('next')
      const safeTarget =
        nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')
          ? nextPath
          : '/'
      router.push(safeTarget)
      router.refresh()
    } catch (err) {
      console.error(err)
      triggerShake('Network error while signing in. Please try again.')
      toast.error('Network error while signing in')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-login-mesh relative overflow-x-hidden flex items-center justify-center px-4 py-8 sm:px-6 lg:px-10">
      {/* Decorative Soft Floating Orbs */}
      <div className="pointer-events-none absolute -top-28 -left-24 w-80 h-80 sm:w-[440px] sm:h-[440px] rounded-full bg-blue-400/15 blur-3xl animate-float-slow" />
      <div
        className="pointer-events-none absolute -bottom-32 -right-24 w-80 h-80 sm:w-[480px] sm:h-[480px] rounded-full bg-indigo-400/15 blur-3xl animate-float-slow"
        style={{ animationDelay: '2.2s' }}
      />

      <div className="relative z-10 w-full max-w-[1260px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* ─── Left Showcase Column (Big Expressive Typography) ─── */}
        <section className="lg:col-span-6 flex flex-col items-start text-left space-y-5 sm:space-y-6">
          <div
            className="animate-login-rise inline-flex items-center gap-3 px-4 py-2 rounded-2xl bg-white/85 backdrop-blur-md border border-slate-200/80 shadow-sm"
            style={{ animationDelay: '40ms' }}
          >
            <img
              src="/Altruisty-logo.png"
              alt="Altruisty Innovation Pvt Ltd"
              className="h-9 sm:h-11 w-auto object-contain select-none"
            />
            <span className="h-5 w-px bg-slate-200" />
            <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-widest text-blue-700">
              Admin Portal
            </span>
          </div>

          <div
            className="animate-login-rise space-y-3 sm:space-y-4"
            style={{ animationDelay: '140ms' }}
          >
            <h1 className="font-display text-4xl sm:text-5xl xl:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.06]">
              Official Letters,{' '}
              <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500 bg-clip-text text-transparent">
                Delivered Seamlessly.
              </span>
            </h1>
            <p className="font-outfit text-base sm:text-xl text-slate-600 max-w-xl leading-relaxed">
              Generate offer letters &amp; completion certificates, dispatch bulk batches via{' '}
              <span className="font-semibold text-slate-800">altruistyinnovation.com</span>, and
              track live delivery &amp; Resend quotas.
            </p>
          </div>

          {/* Highlight Pills */}
          <div
            className="animate-login-rise flex flex-wrap gap-2.5 sm:gap-3 pt-1"
            style={{ animationDelay: '240ms' }}
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/80 backdrop-blur-sm border border-slate-200/80 text-xs sm:text-sm font-semibold text-slate-700 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-dot" />
              <span>Resend Domain Active</span>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/80 backdrop-blur-sm border border-slate-200/80 text-xs sm:text-sm font-semibold text-slate-700 shadow-xs">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                className="text-blue-600"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>Encrypted Studio Access</span>
            </div>
          </div>
        </section>

        {/* ─── Right Big Interactive Login Card ─── */}
        <section
          className="lg:col-span-6 w-full animate-login-rise"
          style={{ animationDelay: '200ms' }}
        >
          <div
            className={`relative rounded-[28px] sm:rounded-[32px] p-[1.5px] bg-gradient-to-br from-blue-500/30 via-indigo-400/20 to-slate-200/80 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.16)] ${
              shake ? 'animate-login-shake' : ''
            }`}
          >
            <div className="bg-white/95 backdrop-blur-2xl rounded-[27px] sm:rounded-[31px] p-6 sm:p-10 lg:p-12">
              <div className="mb-7 sm:mb-9">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <span className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
                    Welcome Back
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/70">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                    v2.0 Suite
                  </span>
                </div>
                <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                  Sign in to Studio
                </h2>
                <p className="font-outfit text-sm sm:text-base text-slate-500 mt-1.5">
                  Default admin username is pre-filled for instant access.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6" noValidate>
                {/* Creative Username Input */}
                <div
                  className="animate-login-rise"
                  style={{ animationDelay: '300ms' }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="login-username"
                      className="font-outfit text-sm sm:text-base font-bold text-slate-700"
                    >
                      Username / Email
                    </label>
                    {isDefaultAutofilled ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 transition-all">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        Autofilled Default
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setUsername(defaultUsername)}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 underline underline-offset-2 cursor-pointer"
                      >
                        Autofill Default
                      </button>
                    )}
                  </div>

                  <div
                    className={`group relative rounded-2xl p-[1.5px] transition-all duration-300 ${
                      focusedField === 'username'
                        ? 'bg-gradient-to-r from-blue-600 via-indigo-500 to-sky-500 shadow-[0_10px_25px_-8px_rgba(37,99,235,0.35)] -translate-y-0.5'
                        : 'bg-slate-200 hover:bg-slate-300'
                    }`}
                  >
                    <div className="relative flex items-center bg-slate-50/90 group-focus-within:bg-white rounded-[15px] transition-colors duration-200">
                      <span
                        className={`pl-4 sm:pl-5 transition-colors duration-200 ${
                          focusedField === 'username' ? 'text-blue-600' : 'text-slate-400'
                        }`}
                      >
                        <svg
                          width="22"
                          height="22"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                      </span>
                      <input
                        id="login-username"
                        name="username"
                        type="text"
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        onFocus={() => setFocusedField('username')}
                        onBlur={() => setFocusedField(null)}
                        placeholder="altruisty@altruistyinnovation.com"
                        className="font-outfit w-full bg-transparent text-slate-900 text-base sm:text-lg font-semibold px-3.5 sm:px-4 py-4 sm:py-5 outline-none placeholder:text-slate-400 placeholder:font-normal"
                      />
                    </div>
                  </div>
                </div>

                {/* Creative Password Input */}
                <div
                  className="animate-login-rise"
                  style={{ animationDelay: '400ms' }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="login-password"
                      className="font-outfit text-sm sm:text-base font-bold text-slate-700"
                    >
                      Password
                    </label>
                    <span className="font-mono text-[11px] text-slate-400">
                      {password.length > 0 ? `${password.length} chars entered` : 'Required'}
                    </span>
                  </div>

                  <div
                    className={`group relative rounded-2xl p-[1.5px] transition-all duration-300 ${
                      focusedField === 'password'
                        ? 'bg-gradient-to-r from-blue-600 via-indigo-500 to-sky-500 shadow-[0_10px_25px_-8px_rgba(37,99,235,0.35)] -translate-y-0.5'
                        : 'bg-slate-200 hover:bg-slate-300'
                    }`}
                  >
                    <div className="relative flex items-center bg-slate-50/90 group-focus-within:bg-white rounded-[15px] transition-colors duration-200">
                      <span
                        className={`pl-4 sm:pl-5 transition-colors duration-200 ${
                          focusedField === 'password' ? 'text-blue-600' : 'text-slate-400'
                        }`}
                      >
                        <svg
                          width="22"
                          height="22"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                      </span>
                      <input
                        id="login-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onFocus={() => setFocusedField('password')}
                        onBlur={() => setFocusedField(null)}
                        placeholder="Enter your studio password"
                        className="font-outfit w-full bg-transparent text-slate-900 text-base sm:text-lg font-semibold px-3.5 sm:px-4 py-4 sm:py-5 outline-none placeholder:text-slate-400 placeholder:font-normal tracking-wide"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="mr-3 p-2.5 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50/80 transition-all duration-200 cursor-pointer active:scale-95"
                      >
                        {showPassword ? (
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                            <line x1="1" y1="1" x2="23" y2="23" />
                          </svg>
                        ) : (
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Error Alert */}
                {errorMsg && (
                  <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-red-50 border border-red-200/80 text-red-700 text-sm font-medium">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="shrink-0"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Big Interactive Submit Button */}
                <div
                  className="animate-login-rise pt-1"
                  style={{ animationDelay: '500ms' }}
                >
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-glint w-full py-4 sm:py-5 px-6 rounded-2xl font-outfit text-base sm:text-lg font-bold text-white bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-[0_14px_30px_-8px_rgba(37,99,235,0.5)] hover:shadow-[0_18px_36px_-8px_rgba(37,99,235,0.6)] active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <svg
                          className="animate-spin h-5 w-5 text-white"
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                          />
                        </svg>
                        <span>Authenticating Studio...</span>
                      </>
                    ) : (
                      <>
                        <span>Enter Document Studio</span>
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M5 12h14" />
                          <path d="m12 5 7 7-7 7" />
                        </svg>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

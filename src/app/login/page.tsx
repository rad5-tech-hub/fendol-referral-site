'use client'

import React, { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { AlertCircle, Check, ChevronLeft, Eye, EyeOff, Loader2, Mail } from 'lucide-react'
import { forgotPassword, login } from '@/api/auth'
import { savePendingOtpVerification } from '@/api/authFlow'
import { ApiError, saveAuthSession } from '@/api/client'
import { useAgentSession } from '@/context/AgentSessionContext'
import { DEFAULT_AGENT } from '@/lib/fendol-data'
import {
  formatNigerianPhone,
  getPasswordMeterColor,
  getPasswordScore,
  isValidEmail,
  normalizeNigerianPhone,
  validatePasswordRule,
} from '@/lib/validation'

type AuthMode = 'login' | 'signedin' | 'forgot' | 'sent' | 'otp' | 'newpw' | 'done'

function LoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const nextPath = searchParams.get('next') || '/agent'
  const { setIsNewAgentView } = useAgentSession()

  const [mode, setMode] = useState<AuthMode>('login')
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [remember, setRemember] = useState(false)
  const [errs, setErrs] = useState<{ id?: string; pw?: string }>({})
  const [badLogin, setBadLogin] = useState(false)
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Recovery state
  const [method, setMethod] = useState<'email' | 'phone'>('email')
  const [rec, setRec] = useState('')
  const [recErr, setRecErr] = useState('')
  const [otp, setOtp] = useState('')
  const [otpBad, setOtpBad] = useState(false)
  const [np1, setNp1] = useState('')
  const [np2, setNp2] = useState('')
  const [npErr, setNpErr] = useState<{ a?: string; b?: boolean }>({})

  const pwScore = getPasswordScore(np1)
  const meterColor = getPasswordMeterColor(pwScore)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    const v = id.trim()
    const nextErrs: { id?: string; pw?: string } = {}
    if (!v) nextErrs.id = 'Enter your email address or phone number.'
    else if (!isValidEmail(v) && !normalizeNigerianPhone(v)) {
      nextErrs.id = 'Enter a valid email address or Nigerian mobile number (+234 then 10 digits).'
    }
    if (!pw) nextErrs.pw = 'Enter your password.'

    if (nextErrs.id || nextErrs.pw) {
      setErrs(nextErrs)
      setBadLogin(false)
      return
    }

    setBusy(true)
    setErrs({})
    setBadLogin(false)
    setUnverifiedEmail(null)

    try {
      await login({ email: v, password: pw })
      setIsNewAgentView(false)
      setBusy(false)
      setMode('signedin')
      setPw('')
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.status === 403 ||
          err.code === 'EMAIL_NOT_VERIFIED' ||
          /verif/i.test(err.message))
      ) {
        setBusy(false)
        setUnverifiedEmail(isValidEmail(v) ? v.toLowerCase() : '')
        setPw('')
        return
      }
      if (err instanceof ApiError && err.code === 'INVALID_CREDENTIALS') {
        setBusy(false)
        setBadLogin(true)
        setPw('')
        return
      }
      // Demo credential fallback when backend is unreachable
      const known =
        v.toLowerCase() === 'chioma.adeyemi@gmail.com' ||
        normalizeNigerianPhone(v) === '8034127765'
      if (known && pw === 'Fendol#2026') {
        saveAuthSession(
          {
            accessToken: 'demo-session-token',
            refreshToken: 'demo-refresh-token',
            refreshTokenExpiresAt: new Date(Date.now() + 30 * 864e5).toISOString(),
            agent: {
              agentId: DEFAULT_AGENT.agentId,
              fullname: DEFAULT_AGENT.fullname,
              email: DEFAULT_AGENT.email,
              phoneNumber: `+234${DEFAULT_AGENT.phoneNumber.replace(/\s+/g, '')}`,
              referralCode: DEFAULT_AGENT.referralCode,
              referralLink: `https://${DEFAULT_AGENT.referralLink}`,
            },
          },
          remember
        )
        setIsNewAgentView(false)
        setBusy(false)
        setMode('signedin')
        setPw('')
      } else {
        setBusy(false)
        setBadLogin(true)
        setPw('')
      }
    }
  }

  const handleSendReset = async () => {
    if (method === 'phone') {
      if (!normalizeNigerianPhone(rec)) {
        setRecErr('Enter a Nigerian mobile number: +234 then 10 digits.')
        return
      }
      setMode('otp')
      setOtp('')
      setOtpBad(false)
      return
    }
    if (!isValidEmail(rec)) {
      setRecErr('Enter a full email address, like name@example.com.')
      return
    }
    try {
      await forgotPassword({ email: rec.trim() })
    } catch {
      // Non-enumerating UX: always show "Check your email"
    }
    setMode('sent')
  }

  const recShown =
    method === 'phone'
      ? `+234 ${formatNigerianPhone(normalizeNigerianPhone(rec) || '')}`
      : rec.trim()

  return (
    <div className="min-h-screen bg-[#FCF6F1] text-[#1F1F1F] flex flex-col relative overflow-hidden">
      <svg
        aria-hidden="true"
        width="760"
        height="760"
        viewBox="0 0 760 760"
        className="pointer-events-none absolute -left-[260px] -bottom-[320px] opacity-50"
      >
        <circle cx="380" cy="380" r="140" fill="none" stroke="#EDCFB6" strokeWidth="2" />
        <circle cx="380" cy="380" r="240" fill="none" stroke="#EDCFB6" strokeWidth="2" />
        <circle cx="380" cy="380" r="340" fill="none" stroke="#EDCFB6" strokeWidth="2" />
      </svg>

      <header className="relative max-w-[1240px] w-full mx-auto px-6 py-5 flex items-center justify-between gap-3">
        <Link href="/" className="inline-flex">
          <img
            src="/fendol-logo.png"
            alt="Fendol Fish — Refer & Earn home"
            className="h-10 w-auto"
          />
        </Link>
        <Link
          href="/register"
          className="text-[14px] font-bold text-[#512728] hover:text-[#A15A20] transition-colors"
        >
          Become an agent →
        </Link>
      </header>

      <main className="relative flex-1 flex items-center justify-center px-4 pt-4 pb-16">
        <div className="w-full max-w-[460px] bg-white border border-[#F0E4D8] rounded-[24px] p-7 sm:p-8 shadow-[0_24px_48px_-16px_rgba(81,39,40,0.16)]">
          {/* Login Form */}
          {mode === 'login' ? (
            <form onSubmit={handleLogin} noValidate className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <h1 className="m-0 font-display text-[32px] font-bold text-[#512728]">
                  Welcome back
                </h1>
                <p className="m-0 text-[15px] text-[#5C5C5C]">
                  Log in with your email address or phone number.
                </p>
              </div>

              {unverifiedEmail !== null ? (
                <div
                  role="alert"
                  className="flex gap-3 bg-[#FCF6F1] border border-[#E0AE86] rounded-[12px] px-3.5 py-3 animate-fds-up"
                >
                  <Mail className="w-5 h-5 text-[#A15A20] shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-1.5">
                    <b className="text-[14px] text-[#512728]">Email not verified yet</b>
                    <span className="text-[13px] leading-[1.5] text-[#3A3A3A]">
                      Please verify your email address with the 6-digit code we sent you before
                      logging in.
                    </span>
                    {unverifiedEmail ? (
                      <button
                        type="button"
                        onClick={() => {
                          savePendingOtpVerification(unverifiedEmail)
                          router.push('/register')
                        }}
                        className="self-start border-0 bg-transparent p-0 text-[13px] font-bold text-[#A15A20] hover:text-[#84481A] underline cursor-pointer"
                      >
                        Enter verification code →
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {badLogin ? (
                <div
                  role="alert"
                  className="flex gap-3 bg-[#FDECEA] border border-[#F1C2BC] rounded-[12px] px-3.5 py-3 animate-fds-up"
                >
                  <AlertCircle className="w-5 h-5 text-[#A1281C] shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-0.5">
                    <b className="text-[14px] text-[#A1281C]">
                      Those details don’t match an agent account
                    </b>
                    <span className="text-[13px] leading-[1.5] text-[#3A3A3A]">
                      Check your email or phone number and password, or reset your password.
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="flex flex-col gap-1.5">
                <label htmlFor="login-id" className="text-[14px] font-semibold">
                  Email or phone number
                </label>
                <div
                  className={`h-[50px] rounded-[10px] px-3.5 flex items-center gap-2 border bg-white ${
                    errs.id
                      ? 'border-[#B42318] shadow-[0_0_0_3px_rgba(180,35,24,0.10)]'
                      : 'border-[#D2D5DA] focus-within:border-[#A15A20]'
                  }`}
                >
                  <input
                    id="login-id"
                    value={id}
                    onChange={(e) => {
                      setId(e.target.value)
                      setErrs((p) => ({ ...p, id: '' }))
                      setBadLogin(false)
                    }}
                    autoComplete="username"
                    placeholder="name@example.com or 803 412 7765"
                    className="flex-1 min-w-0 border-0 outline-none text-[16px] bg-transparent"
                  />
                </div>
                {errs.id ? (
                  <span className="text-[13px] font-semibold text-[#A1281C]">{errs.id}</span>
                ) : null}
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-baseline">
                  <label htmlFor="login-pw" className="text-[14px] font-semibold">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot')
                      setMethod(normalizeNigerianPhone(id) ? 'phone' : 'email')
                      setRec(id)
                      setRecErr('')
                      setPw('')
                    }}
                    className="border-0 bg-transparent p-0 text-[14px] font-bold text-[#A15A20] hover:text-[#84481A] cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div
                  className={`h-[50px] rounded-[10px] pl-3.5 pr-1 flex items-center gap-2 border bg-white ${
                    errs.pw || badLogin
                      ? 'border-[#B42318] shadow-[0_0_0_3px_rgba(180,35,24,0.10)]'
                      : 'border-[#D2D5DA] focus-within:border-[#A15A20]'
                  }`}
                >
                  <input
                    id="login-pw"
                    type={showPw ? 'text' : 'password'}
                    value={pw}
                    onChange={(e) => {
                      setPw(e.target.value)
                      setErrs((p) => ({ ...p, pw: '' }))
                      setBadLogin(false)
                    }}
                    autoComplete="current-password"
                    className="flex-1 min-w-0 border-0 outline-none text-[16px] bg-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    className="w-11 h-11 rounded-[8px] text-[#5C5C5C] hover:bg-[#F8F9FA] inline-flex items-center justify-center cursor-pointer"
                  >
                    {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {errs.pw ? (
                  <span className="text-[13px] font-semibold text-[#A1281C]">{errs.pw}</span>
                ) : null}
              </div>

              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={remember}
                  onClick={() => setRemember((v) => !v)}
                  className="flex items-center gap-2.5 border-0 bg-transparent p-0 cursor-pointer text-[14px] text-[#1F1F1F] self-start min-h-[32px]"
                >
                  <span
                    className="shrink-0 w-5 h-5 rounded-[6px] inline-flex items-center justify-center border-2"
                    style={{
                      backgroundColor: remember ? '#A15A20' : '#FFFFFF',
                      borderColor: remember ? '#A15A20' : '#A3A3A3',
                    }}
                  >
                    {remember ? <Check className="w-3.5 h-3.5 text-white stroke-[3.5]" /> : null}
                  </span>
                  Keep me logged in on this device
                </button>
                <span className="text-[12px] text-[#5C5C5C] pl-[30px]">
                  Leave this unticked on shared or public devices.
                </span>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="h-[52px] border-0 rounded-[12px] bg-[#A15A20] hover:bg-[#84481A] text-white text-[16px] font-bold cursor-pointer flex items-center justify-center gap-2.5 transition-colors"
              >
                {busy ? <Loader2 className="w-[18px] h-[18px] animate-spin" /> : null}
                {busy ? 'Logging in…' : 'Log in'}
              </button>

              <p className="m-0 text-[12px] text-[#5C5C5C] text-center">
                Demo account: <span className="font-mono-code">chioma.adeyemi@gmail.com</span> or{' '}
                <span className="font-mono-code">803 412 7765</span> · password{' '}
                <span className="font-mono-code">Fendol#2026</span>
              </p>

              <div className="flex items-center gap-3 text-[13px] text-[#5C5C5C]">
                <span className="flex-1 h-px bg-[#E5E7EB]" />
                New to Refer &amp; Earn?
                <span className="flex-1 h-px bg-[#E5E7EB]" />
              </div>

              <Link
                href="/register"
                className="h-[50px] rounded-[12px] border border-[#D2D5DA] hover:bg-[#F8F9FA] text-[#1F1F1F] flex items-center justify-center text-[15px] font-bold transition-colors"
              >
                Become an agent
              </Link>
            </form>
          ) : null}

          {/* Signed in */}
          {mode === 'signedin' ? (
            <div role="status" className="flex flex-col items-center text-center gap-3.5 animate-fds-up">
              <span className="w-16 h-16 rounded-full bg-[#E6F4EC] text-[#1E6B43] flex items-center justify-center">
                <Check className="w-[30px] h-[30px] stroke-[2.4]" />
              </span>
              <h1 className="m-0 text-[24px] font-extrabold">You’re logged in</h1>
              <p className="m-0 text-[14px] text-[#5C5C5C]">
                {remember
                  ? 'You’ll stay logged in on this device until you log out.'
                  : 'You’ll be logged out when you close the browser.'}
              </p>
              <button
                type="button"
                onClick={() => router.push(nextPath.startsWith('/') ? nextPath : '/agent')}
                className="h-[50px] px-[22px] rounded-[12px] bg-[#A15A20] hover:bg-[#84481A] text-white inline-flex items-center text-[15px] font-bold cursor-pointer border-0"
              >
                Go to my dashboard
              </button>
            </div>
          ) : null}

          {/* Forgot password */}
          {mode === 'forgot' ? (
            <div className="flex flex-col gap-4 animate-fds-up">
              <button
                type="button"
                onClick={() => setMode('login')}
                className="self-start border-0 bg-transparent p-0 inline-flex items-center gap-1.5 text-[14px] font-bold text-[#A15A20] cursor-pointer min-h-[32px]"
              >
                <ChevronLeft className="w-4 h-4" />
                Back to log in
              </button>
              <div className="flex flex-col gap-1.5">
                <h1 className="m-0 font-display text-[30px] font-bold text-[#512728]">
                  Reset your password
                </h1>
                <p className="m-0 text-[15px] leading-[1.55] text-[#5C5C5C]">
                  Use the email address or phone number on your agent account.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Recovery method"
                className="grid grid-cols-2 p-1 bg-[#F2F3F5] rounded-[12px] gap-0.5"
              >
                {(['email', 'phone'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={method === m}
                    onClick={() => {
                      setMethod(m)
                      setRec('')
                      setRecErr('')
                    }}
                    className={`h-[42px] border-0 rounded-[9px] cursor-pointer text-[14px] font-bold transition-all ${
                      method === m
                        ? 'bg-white text-[#1F1F1F] shadow-[0_1px_2px_rgba(16,24,40,0.1)]'
                        : 'bg-transparent text-[#5C5C5C]'
                    }`}
                  >
                    {m === 'email' ? 'Email address' : 'Phone number'}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="rec-id" className="text-[14px] font-semibold">
                  {method === 'phone' ? 'Phone number' : 'Email address'}
                </label>
                <div
                  className={`h-[50px] rounded-[10px] px-3.5 flex items-center gap-2 border bg-white ${
                    recErr
                      ? 'border-[#B42318] shadow-[0_0_0_3px_rgba(180,35,24,0.10)]'
                      : 'border-[#D2D5DA] focus-within:border-[#A15A20]'
                  }`}
                >
                  {method === 'phone' ? (
                    <span className="text-[15px] font-semibold text-[#3A3A3A] pr-2.5 border-r border-[#E5E7EB]">
                      +234
                    </span>
                  ) : null}
                  <input
                    id="rec-id"
                    value={rec}
                    onChange={(e) => {
                      setRec(e.target.value)
                      setRecErr('')
                    }}
                    placeholder={method === 'phone' ? '803 412 7765' : 'name@example.com'}
                    className="flex-1 min-w-0 border-0 outline-none text-[16px] bg-transparent"
                  />
                </div>
                {recErr ? (
                  <span className="text-[13px] font-semibold text-[#A1281C]">{recErr}</span>
                ) : null}
              </div>

              <button
                type="button"
                onClick={handleSendReset}
                className="h-[52px] border-0 rounded-[12px] bg-[#A15A20] hover:bg-[#84481A] text-white text-[16px] font-bold cursor-pointer"
              >
                {method === 'phone' ? 'Send code by SMS' : 'Send reset link'}
              </button>
            </div>
          ) : null}

          {/* Email Sent */}
          {mode === 'sent' ? (
            <div role="status" className="flex flex-col items-center text-center gap-3.5 animate-fds-up">
              <div className="w-16 h-16 rounded-full bg-[#E8F0FB] text-[#1D4E89] flex items-center justify-center">
                <Mail className="w-7 h-7" />
              </div>
              <h1 className="m-0 text-[24px] font-extrabold">Check your email</h1>
              <p className="m-0 text-[15px] leading-[1.6] text-[#5C5C5C]">
                If an agent account uses <b className="text-[#1F1F1F]">{recShown}</b>, we’ve sent a
                password reset link. For your security, it only works for a limited time.
              </p>
              <button
                type="button"
                onClick={() => {
                  setNp1('')
                  setNp2('')
                  setNpErr({})
                  setMode('newpw')
                }}
                className="h-12 px-5 rounded-[12px] border border-dashed border-[#A15A20] bg-[#FCF6F1] text-[#84481A] text-[14px] font-bold cursor-pointer"
              >
                Continue with reset link
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="border-0 bg-transparent text-[14px] font-bold text-[#A15A20] cursor-pointer min-h-[40px]"
              >
                Back to log in
              </button>
            </div>
          ) : null}

          {/* SMS OTP */}
          {mode === 'otp' ? (
            <div className="flex flex-col gap-4 animate-fds-up">
              <div className="flex flex-col gap-1.5">
                <h1 className="m-0 text-[26px] font-extrabold">Enter the 6-digit code</h1>
                <p className="m-0 text-[15px] leading-[1.55] text-[#5C5C5C]">
                  If an agent account uses <b className="text-[#1F1F1F]">{recShown}</b>, we’ve sent
                  a code by SMS.
                </p>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="otp" className="text-[14px] font-semibold">
                  Verification code
                </label>
                <input
                  id="otp"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                    setOtpBad(false)
                  }}
                  placeholder="••••••"
                  autoComplete="one-time-code"
                  className={`h-[50px] rounded-[10px] px-3.5 w-full font-mono-code text-[22px] tracking-[0.4em] text-center border outline-none ${
                    otpBad ? 'border-[#B42318]' : 'border-[#D2D5DA] focus:border-[#A15A20]'
                  }`}
                />
                {otpBad ? (
                  <span className="text-[13px] font-semibold text-[#A1281C]">
                    That code isn’t right. Check the SMS and try again.
                  </span>
                ) : null}
                <span className="text-[12px] text-[#5C5C5C]">Demo code: 482915</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (otp === '482915') {
                    setNp1('')
                    setNp2('')
                    setNpErr({})
                    setMode('newpw')
                  } else {
                    setOtpBad(true)
                  }
                }}
                className="h-[52px] border-0 rounded-[12px] bg-[#A15A20] hover:bg-[#84481A] text-white text-[16px] font-bold cursor-pointer"
              >
                Verify code
              </button>
              <button
                type="button"
                onClick={() => {
                  setOtp('')
                  setOtpBad(false)
                }}
                className="border-0 bg-transparent text-[14px] font-bold text-[#A15A20] cursor-pointer min-h-[40px]"
              >
                Send a new code
              </button>
            </div>
          ) : null}

          {/* Set New Password */}
          {mode === 'newpw' ? (
            <div className="flex flex-col gap-4 animate-fds-up">
              <div className="flex flex-col gap-1.5">
                <h1 className="m-0 text-[26px] font-extrabold">Create a new password</h1>
                <p className="m-0 text-[14px] text-[#5C5C5C]">
                  Same rules as registration: at least 8 characters, including a letter and a
                  number.
                </p>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="np1" className="text-[14px] font-semibold">
                  New password
                </label>
                <input
                  id="np1"
                  type="password"
                  value={np1}
                  onChange={(e) => {
                    setNp1(e.target.value)
                    setNpErr({})
                  }}
                  autoComplete="new-password"
                  className={`h-[50px] rounded-[10px] px-3.5 text-[16px] w-full border outline-none ${
                    npErr.a ? 'border-[#B42318]' : 'border-[#D2D5DA] focus:border-[#A15A20]'
                  }`}
                />
                <div className="flex gap-1">
                  {[0, 1, 2, 3].map((i) => (
                    <span
                      key={i}
                      className="flex-1 h-1 rounded-[2px]"
                      style={{ backgroundColor: i < pwScore ? meterColor : '#E5E7EB' }}
                    />
                  ))}
                </div>
                {npErr.a ? (
                  <span className="text-[13px] font-semibold text-[#A1281C]">{npErr.a}</span>
                ) : null}
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="np2" className="text-[14px] font-semibold">
                  Confirm new password
                </label>
                <input
                  id="np2"
                  type="password"
                  value={np2}
                  onChange={(e) => {
                    setNp2(e.target.value)
                    setNpErr({})
                  }}
                  autoComplete="new-password"
                  className={`h-[50px] rounded-[10px] px-3.5 text-[16px] w-full border outline-none ${
                    npErr.b ? 'border-[#B42318]' : 'border-[#D2D5DA] focus:border-[#A15A20]'
                  }`}
                />
                {npErr.b ? (
                  <span className="text-[13px] font-semibold text-[#A1281C]">
                    Passwords don’t match. Check both fields.
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => {
                  const a = validatePasswordRule(np1)
                  const b = !np2 || np2 !== np1
                  if (a || b) {
                    setNpErr({ a, b })
                    return
                  }
                  setNp1('')
                  setNp2('')
                  setMode('done')
                }}
                className="h-[52px] border-0 rounded-[12px] bg-[#A15A20] hover:bg-[#84481A] text-white text-[16px] font-bold cursor-pointer"
              >
                Update password
              </button>
            </div>
          ) : null}

          {/* Done */}
          {mode === 'done' ? (
            <div role="status" className="flex flex-col items-center text-center gap-3.5 animate-fds-up">
              <span className="w-16 h-16 rounded-full bg-[#E6F4EC] text-[#1E6B43] flex items-center justify-center">
                <Check className="w-[30px] h-[30px] stroke-[2.4]" />
              </span>
              <h1 className="m-0 text-[24px] font-extrabold">Password updated</h1>
              <p className="m-0 text-[14px] leading-[1.55] text-[#5C5C5C]">
                You’ve been signed out of other devices. A security notification has been sent and
                recorded.
              </p>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="h-[50px] px-[22px] rounded-[12px] border-0 bg-[#A15A20] hover:bg-[#84481A] text-white text-[15px] font-bold cursor-pointer"
              >
                Log in
              </button>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FCF6F1]" />}>
      <LoginContent />
    </Suspense>
  )
}

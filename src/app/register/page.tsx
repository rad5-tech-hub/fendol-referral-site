'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  Copy,
  Eye,
  EyeOff,
  Link2,
  Loader2,
  Mail,
  RefreshCw,
} from 'lucide-react'
import { login, registerAgent, resendEmailOtp, verifyEmailOtp } from '@/api/auth'
import { clearAuthFlow, getAuthFlow, savePendingOtpVerification, saveVerifiedAccount } from '@/api/authFlow'
import { ApiError } from '@/api/client'
import { useAgentSession } from '@/context/AgentSessionContext'
import {
  formatNigerianPhone,
  getPasswordMeterColor,
  getPasswordScore,
  getPasswordStrengthLabel,
  isValidEmail,
  normalizeNigerianPhone,
  validatePasswordRule,
} from '@/lib/validation'

interface FormErrors {
  name?: string
  email?: string
  phone?: string
  pw?: string
  pw2?: string
  terms?: boolean
}

export default function RegisterPage() {
  const { updateAgentProfile, setIsNewAgentView } = useAgentSession()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [terms, setTerms] = useState(false)
  const [showPw1, setShowPw1] = useState(false)
  const [showPw2, setShowPw2] = useState(false)

  const [errors, setErrors] = useState<FormErrors>({})
  const [banner, setBanner] = useState<'email' | 'phone' | null>(null)
  const [serverError, setServerError] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'verify_otp' | 'verifying' | 'success'>('idle')
  const [pendingEmail, setPendingEmail] = useState('')
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', ''])
  const [otpError, setOtpError] = useState('')
  const [otpInfo, setOtpInfo] = useState('')
  const [resending, setResending] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [autoSignedIn, setAutoSignedIn] = useState(false)
  const [issued, setIssued] = useState({ id: '', code: '' })
  const otpRefs = useRef<(HTMLInputElement | null)[]>([])

  const loading = status === 'loading'
  const verifying = status === 'verifying'
  const score = getPasswordScore(pw)
  const meterColor = getPasswordMeterColor(score)
  const normalizedPhone = normalizeNigerianPhone(phone)

  useEffect(() => {
    const flow = getAuthFlow()
    if (flow?.step === 'verify_otp' && flow.email) {
      setPendingEmail(flow.email)
      setEmail((prev) => prev || flow.email)
      setStatus('verify_otp')
    }
  }, [])

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setTimeout(() => setResendCooldown((prev) => Math.max(0, prev - 1)), 1000)
    return () => clearTimeout(timer)
  }, [resendCooldown])

  const clearFieldError = (field: keyof FormErrors) => {
    setErrors((prev) => {
      const next = { ...prev }
      delete next[field]
      return next
    })
    if ((field === 'email' && banner === 'email') || (field === 'phone' && banner === 'phone')) {
      setBanner(null)
    }
  }

  const validate = (): FormErrors => {
    const next: FormErrors = {}
    if (!name.trim()) next.name = 'Enter your full name.'
    else if (name.trim().split(/\s+/).length < 2) next.name = 'Enter your first and last name.'

    if (!email.trim()) next.email = 'Enter your email address.'
    else if (!isValidEmail(email)) next.email = 'Enter a full email address, like name@example.com.'

    if (!phone.trim()) next.phone = 'Enter your phone number.'
    else if (!normalizeNigerianPhone(phone)) {
      next.phone = 'Enter a Nigerian mobile number: +234 then 10 digits, e.g. 803 412 7765.'
    }

    const pwErr = validatePasswordRule(pw)
    if (!pw) next.pw = 'Create a password.'
    else if (pwErr) next.pw = pwErr

    if (!pw2) next.pw2 = 'Re-enter your password.'
    else if (pw && pw2 !== pw) next.pw2 = 'Passwords don’t match. Check both fields.'

    if (!terms) next.terms = true
    return next
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading || status === 'success') return

    const nextErrors = validate()
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setStatus('loading')
    setErrors({})
    setBanner(null)
    setServerError('')

    const norm = normalizeNigerianPhone(phone) || phone.replace(/\D/g, '')
    const formattedPhone = `+234${norm}`
    const normalizedEmail = email.trim().toLowerCase()

    try {
      const res = await registerAgent({
        fullname: name.trim(),
        email: normalizedEmail,
        phoneNumber: formattedPhone,
        password: pw,
      })
      const targetEmail = (res.email || normalizedEmail).toLowerCase()
      savePendingOtpVerification(targetEmail)
      setPendingEmail(targetEmail)
      setOtpDigits(['', '', '', '', '', ''])
      setOtpError('')
      setOtpInfo('')
      setResendCooldown(60)
      setStatus('verify_otp')
      setTimeout(() => otpRefs.current[0]?.focus(), 50)
    } catch (err) {
      setStatus('idle')
      if (err instanceof ApiError) {
        if (err.code === 'AGENT_EXISTS') {
          const isPhoneConflict = err.message.toLowerCase().includes('phone')
          setBanner(isPhoneConflict ? 'phone' : 'email')
          setErrors(
            isPhoneConflict
              ? { phone: 'An agent account already uses this phone number.' }
              : { email: 'An agent account already uses this email.' }
          )
          return
        }
        if (err.code === 'VALIDATION_ERROR' && err.details?.length) {
          const mapped: FormErrors = {}
          for (const d of err.details) {
            if (d.field === 'fullname') mapped.name = d.message
            if (d.field === 'email') mapped.email = d.message
            if (d.field === 'phoneNumber') mapped.phone = d.message
            if (d.field === 'password') mapped.pw = d.message
          }
          setErrors(mapped)
          return
        }
        setServerError(err.message || 'Could not create your account. Please try again.')
        return
      }
      setServerError('Something went wrong while creating your account. Please try again.')
    }
  }

  const handleOtpChange = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, '')
    if (!cleaned && value !== '') return

    // Handle multi-digit paste/autofill into any box
    if (cleaned.length > 1) {
      const next = [...otpDigits]
      for (let i = 0; i < 6; i++) {
        next[i] = cleaned[i] || ''
      }
      setOtpDigits(next)
      setOtpError('')
      const nextFocus = Math.min(cleaned.length, 5)
      otpRefs.current[nextFocus]?.focus()
      return
    }

    const next = [...otpDigits]
    next[index] = cleaned.slice(-1)
    setOtpDigits(next)
    setOtpError('')
    if (cleaned && index < 5) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!digits) return
    const next = Array.from({ length: 6 }, (_, i) => digits[i] || '')
    setOtpDigits(next)
    setOtpError('')
    otpRefs.current[Math.min(digits.length, 5)]?.focus()
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (verifying) return

    const code = otpDigits.join('')
    if (code.length !== 6) {
      setOtpError('Enter all 6 digits from your verification email.')
      return
    }

    setStatus('verifying')
    setOtpError('')
    setOtpInfo('')

    try {
      const verifyRes = await verifyEmailOtp({ email: pendingEmail, otp: code })
      saveVerifiedAccount(pendingEmail, verifyRes)

      const resolvedAgentId = verifyRes.agentId
      const resolvedCode = verifyRes.referralCode
      const resolvedLink = (verifyRes.referralLink || '').replace(/^https?:\/\//i, '')
      setIssued({ id: resolvedAgentId, code: resolvedCode })

      let signedIn = false
      if (pw) {
        try {
          const loginRes = await login({ email: pendingEmail, password: pw })
          signedIn = true
          if (loginRes.agent) {
            updateAgentProfile({
              agentId: loginRes.agent.agentId || resolvedAgentId,
              fullname: loginRes.agent.fullname || name.trim(),
              email: loginRes.agent.email || pendingEmail,
              phoneNumber: loginRes.agent.phoneNumber || formatNigerianPhone(normalizedPhone || ''),
              referralCode: loginRes.agent.referralCode || resolvedCode,
              referralLink: (loginRes.agent.referralLink || resolvedLink).replace(/^https?:\/\//i, ''),
            })
          }
        } catch {
          signedIn = false
        }
      }

      if (!signedIn) {
        updateAgentProfile({
          agentId: resolvedAgentId,
          ...(name.trim() ? { fullname: name.trim() } : {}),
          email: pendingEmail,
          ...(normalizedPhone ? { phoneNumber: formatNigerianPhone(normalizedPhone) } : {}),
          referralCode: resolvedCode,
          ...(resolvedLink ? { referralLink: resolvedLink } : {}),
        })
      }

      clearAuthFlow()
      setAutoSignedIn(signedIn)
      setIsNewAgentView(true)
      setStatus('success')
    } catch (err) {
      setStatus('verify_otp')
      if (err instanceof ApiError) {
        if (err.code === 'INVALID_OTP') {
          setOtpError('That verification code is invalid. Check your email and try again.')
          setOtpDigits(['', '', '', '', '', ''])
          setTimeout(() => otpRefs.current[0]?.focus(), 50)
          return
        }
        if (err.code === 'OTP_EXPIRED') {
          setOtpError('This verification code has expired. Request a new code below.')
          return
        }
        if (err.code === 'MAX_ATTEMPTS_EXCEEDED') {
          setOtpError('Too many incorrect attempts. Request a new verification code below.')
          return
        }
        if (err.code === 'ALREADY_VERIFIED') {
          clearAuthFlow()
          setOtpError('This email is already verified. You can log in to your account now.')
          return
        }
        if (err.code === 'TOO_MANY_REQUESTS') {
          setOtpError('Too many requests. Please wait a moment and try again.')
          return
        }
        setOtpError(err.message || 'Verification failed. Please try again.')
        return
      }
      setOtpError('Could not verify your code. Please check your connection and try again.')
    }
  }

  const handleResendOtp = async () => {
    if (resending || resendCooldown > 0 || !pendingEmail) return
    setResending(true)
    setOtpError('')
    setOtpInfo('')
    try {
      await resendEmailOtp({ email: pendingEmail })
      setResendCooldown(60)
      setOtpDigits(['', '', '', '', '', ''])
      setOtpInfo(`A new 6-digit verification code has been sent to ${pendingEmail}.`)
      setTimeout(() => otpRefs.current[0]?.focus(), 50)
    } catch (err) {
      if (err instanceof ApiError) {
        setOtpError(err.message || 'Could not resend verification code. Please try again.')
      } else {
        setOtpError('Could not resend verification code. Please try again.')
      }
    } finally {
      setResending(false)
    }
  }

  const handleBackToRegister = () => {
    clearAuthFlow()
    setOtpDigits(['', '', '', '', '', ''])
    setOtpError('')
    setOtpInfo('')
    setStatus('idle')
  }

  const firstName = (name.trim() || 'Chioma').split(/\s+/)[0]

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1F1F1F] flex flex-wrap">
      {/* Left Brand Aside */}
      <aside className="flex-1 basis-[420px] bg-[#512728] text-white px-6 py-8 sm:px-12 sm:py-10 flex flex-col gap-8 sm:gap-10 relative overflow-hidden">
        <svg
          aria-hidden="true"
          width="520"
          height="520"
          viewBox="0 0 520 520"
          className="pointer-events-none absolute -right-[200px] -bottom-[180px] opacity-[0.12]"
        >
          <circle cx="260" cy="260" r="90" fill="none" stroke="#EDCFB6" strokeWidth="2" />
          <circle cx="260" cy="260" r="160" fill="none" stroke="#EDCFB6" strokeWidth="2" />
          <circle cx="260" cy="260" r="230" fill="none" stroke="#EDCFB6" strokeWidth="2" />
        </svg>

        <Link
          href="/"
          className="relative self-start bg-white rounded-[12px] px-3 py-2 inline-flex"
        >
          <img
            src="/fendol-logo.png"
            alt="Fendol Fish — back to Refer & Earn"
            className="h-8 w-auto"
          />
        </Link>

        <div className="relative flex flex-col gap-4 max-w-[440px]">
          <h1 className="m-0 font-display text-[32px] sm:text-[44px] leading-[1.08] font-bold tracking-[-0.02em]">
            Become a FENDOL referral agent
          </h1>
          <p className="m-0 text-[17px] leading-[1.6] text-[#F6E8DC]">
            Register free. You’ll get your referral link and code as soon as your account is
            created.
          </p>
        </div>

        <ul className="relative list-none m-0 p-0 flex flex-col gap-4 max-w-[440px]">
          <li className="flex gap-3.5 items-start">
            <span className="shrink-0 w-9 h-9 rounded-[10px] bg-[#6A3536] text-[#EDCFB6] flex items-center justify-center">
              <Link2 className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
            <div>
              <b className="text-[15px]">Your own link and code</b>
              <div className="text-[14px] text-[#EDCFB6] leading-[1.5]">
                For online shoppers and walk-in customers
              </div>
            </div>
          </li>
          <li className="flex gap-3.5 items-start">
            <span className="shrink-0 w-9 h-9 rounded-[10px] bg-[#6A3536] text-[#EDCFB6] flex items-center justify-center">
              <Activity className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
            <div>
              <b className="text-[15px]">Every referral tracked</b>
              <div className="text-[14px] text-[#EDCFB6] leading-[1.5]">
                Status, rate and commission for each order
              </div>
            </div>
          </li>
          <li className="flex gap-3.5 items-start">
            <span className="shrink-0 w-9 h-9 rounded-[10px] bg-[#6A3536] text-[#EDCFB6] flex items-center justify-center">
              <Banknote className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
            <div>
              <b className="text-[15px]">Withdraw on scheduled days</b>
              <div className="text-[14px] text-[#EDCFB6] leading-[1.5]">
                Confirmed earnings paid to your bank account
              </div>
            </div>
          </li>
        </ul>

        <div className="relative mt-auto self-start flex items-stretch bg-[#FCF6F1] rounded-[16px] overflow-hidden text-[#512728]">
          <div className="px-[18px] py-3.5 flex flex-col gap-1">
            <span className="text-[11px] font-bold tracking-[0.1em] uppercase text-[#84481A]">
              Your code will look like
            </span>
            <span className="font-mono-code text-[22px] font-semibold tracking-[0.04em]">
              FEND-XXX-0000
            </span>
          </div>
          <div className="border-l-[1.5px] border-dashed border-[#E0AE86] w-14 flex items-center justify-center text-[#84481A]">
            <Copy className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="flex-[1.3] basis-[320px] min-w-0 flex flex-col px-4 sm:px-12 py-8 sm:py-12 items-center justify-center">
        <div className="w-full max-w-[520px] bg-white border border-[#E5E7EB] rounded-[24px] p-6 sm:p-9 shadow-[0_6px_16px_-4px_rgba(16,24,40,0.06)]">
          {status === 'idle' || status === 'loading' ? (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[18px]">
              <div className="flex flex-col gap-1.5">
                <h2 className="m-0 text-[26px] font-extrabold tracking-[-0.01em]">
                  Create your agent account
                </h2>
                <p className="m-0 text-[15px] text-[#5C5C5C]">
                  Already an agent?{' '}
                  <Link href="/login" className="font-bold text-[#A15A20] hover:text-[#84481A]">
                    Log in
                  </Link>
                </p>
              </div>

              {serverError ? (
                <div
                  role="alert"
                  className="flex gap-3 bg-[#FDECEA] border border-[#F1C2BC] rounded-[12px] px-3.5 py-3 animate-fds-up"
                >
                  <AlertCircle className="w-5 h-5 text-[#A1281C] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="flex flex-col gap-0.5">
                    <b className="text-[14px] text-[#A1281C]">Unable to create account</b>
                    <span className="text-[13px] leading-[1.5] text-[#3A3A3A]">{serverError}</span>
                  </div>
                </div>
              ) : null}

              {banner ? (
                <div
                  role="alert"
                  className="flex gap-3 bg-[#FDECEA] border border-[#F1C2BC] rounded-[12px] px-3.5 py-3 animate-fds-up"
                >
                  <AlertCircle className="w-5 h-5 text-[#A1281C] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="flex flex-col gap-0.5">
                    <b className="text-[14px] text-[#A1281C]">
                      {banner === 'phone'
                        ? 'This phone number is already registered'
                        : 'This email is already registered'}
                    </b>
                    <span className="text-[13px] leading-[1.5] text-[#3A3A3A]">
                      Each person can have one agent account.{' '}
                      <Link href="/login" className="font-bold text-[#A15A20]">
                        Log in instead
                      </Link>
                    </span>
                  </div>
                </div>
              ) : null}

              {/* Full Name */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="name" className="text-[14px] font-semibold">
                  Full name <span aria-hidden="true" className="text-[#A1281C]">*</span>
                </label>
                <div
                  className={`h-[50px] rounded-[10px] px-3.5 flex items-center gap-2.5 border transition-shadow ${
                    loading ? 'bg-[#F8F9FA]' : 'bg-white'
                  } ${
                    errors.name
                      ? 'border-[#B42318] shadow-[0_0_0_3px_rgba(180,35,24,0.10)]'
                      : 'border-[#D2D5DA] focus-within:border-[#A15A20]'
                  }`}
                >
                  <input
                    id="name"
                    name="name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value)
                      clearFieldError('name')
                    }}
                    placeholder="e.g. Chioma Adeyemi"
                    autoComplete="name"
                    required
                    disabled={loading}
                    className="flex-1 min-w-0 h-full border-0 outline-none bg-transparent text-[16px] text-[#1F1F1F]"
                  />
                </div>
                <div
                  className={`flex items-center gap-1.5 text-[13px] leading-[1.45] ${
                    errors.name ? 'text-[#A1281C] font-semibold' : 'text-[#5C5C5C]'
                  }`}
                >
                  {errors.name ? <AlertCircle className="w-3.5 h-3.5 shrink-0" /> : null}
                  {errors.name || 'Use the name on your bank account so payouts go through.'}
                </div>
              </div>

              {/* Email */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="email" className="text-[14px] font-semibold">
                  Email address <span aria-hidden="true" className="text-[#A1281C]">*</span>
                </label>
                <div
                  className={`h-[50px] rounded-[10px] px-3.5 flex items-center gap-2.5 border transition-shadow ${
                    loading ? 'bg-[#F8F9FA]' : 'bg-white'
                  } ${
                    errors.email
                      ? 'border-[#B42318] shadow-[0_0_0_3px_rgba(180,35,24,0.10)]'
                      : 'border-[#D2D5DA] focus-within:border-[#A15A20]'
                  }`}
                >
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      clearFieldError('email')
                    }}
                    placeholder="name@example.com"
                    autoComplete="email"
                    required
                    disabled={loading}
                    className="flex-1 min-w-0 h-full border-0 outline-none bg-transparent text-[16px] text-[#1F1F1F]"
                  />
                </div>
                <div
                  className={`flex items-center gap-1.5 text-[13px] leading-[1.45] ${
                    errors.email ? 'text-[#A1281C] font-semibold' : 'text-[#5C5C5C]'
                  }`}
                >
                  {errors.email ? <AlertCircle className="w-3.5 h-3.5 shrink-0" /> : null}
                  {errors.email || 'We’ll send account and payout updates here.'}
                </div>
              </div>

              {/* Phone */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="phone" className="text-[14px] font-semibold">
                  Phone number <span aria-hidden="true" className="text-[#A1281C]">*</span>
                </label>
                <div
                  className={`h-[50px] rounded-[10px] px-3.5 flex items-center gap-2.5 border transition-shadow ${
                    loading ? 'bg-[#F8F9FA]' : 'bg-white'
                  } ${
                    errors.phone
                      ? 'border-[#B42318] shadow-[0_0_0_3px_rgba(180,35,24,0.10)]'
                      : 'border-[#D2D5DA] focus-within:border-[#A15A20]'
                  }`}
                >
                  <span className="text-[15px] font-semibold text-[#3A3A3A] pr-2.5 border-r border-[#E5E7EB]">
                    +234
                  </span>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value)
                      clearFieldError('phone')
                    }}
                    placeholder="803 412 7765"
                    autoComplete="tel-national"
                    required
                    disabled={loading}
                    className="flex-1 min-w-0 h-full border-0 outline-none bg-transparent text-[16px] text-[#1F1F1F]"
                  />
                </div>
                <div
                  className={`flex items-center gap-1.5 text-[13px] leading-[1.45] ${
                    errors.phone ? 'text-[#A1281C] font-semibold' : 'text-[#5C5C5C]'
                  }`}
                >
                  {errors.phone ? <AlertCircle className="w-3.5 h-3.5 shrink-0" /> : null}
                  {errors.phone ||
                    (phone && normalizedPhone
                      ? `Will be saved as +234 ${formatNigerianPhone(normalizedPhone)}`
                      : 'Nigerian mobile number: 10 digits after +234.')}
                </div>
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="pw" className="text-[14px] font-semibold">
                  Password <span aria-hidden="true" className="text-[#A1281C]">*</span>
                </label>
                <div
                  className={`h-[50px] rounded-[10px] pl-3.5 pr-1.5 flex items-center gap-2 border transition-shadow ${
                    loading ? 'bg-[#F8F9FA]' : 'bg-white'
                  } ${
                    errors.pw
                      ? 'border-[#B42318] shadow-[0_0_0_3px_rgba(180,35,24,0.10)]'
                      : 'border-[#D2D5DA] focus-within:border-[#A15A20]'
                  }`}
                >
                  <input
                    id="pw"
                    name="pw"
                    type={showPw1 ? 'text' : 'password'}
                    value={pw}
                    onChange={(e) => {
                      setPw(e.target.value)
                      clearFieldError('pw')
                    }}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    required
                    disabled={loading}
                    className="flex-1 min-w-0 h-full border-0 outline-none bg-transparent text-[16px] text-[#1F1F1F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw1((v) => !v)}
                    aria-label={showPw1 ? 'Hide password' : 'Show password'}
                    className="w-10 h-10 rounded-[8px] text-[#5C5C5C] hover:bg-[#F8F9FA] inline-flex items-center justify-center cursor-pointer"
                  >
                    {showPw1 ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <div className="flex gap-1 mt-0.5">
                  {[0, 1, 2, 3].map((idx) => (
                    <span
                      key={idx}
                      className="flex-1 h-1 rounded-[2px] transition-colors"
                      style={{ backgroundColor: idx < score ? meterColor : '#E5E7EB' }}
                    />
                  ))}
                </div>
                <div
                  className={`flex items-center gap-1.5 text-[13px] leading-[1.45] ${
                    errors.pw ? 'text-[#A1281C] font-semibold' : 'text-[#5C5C5C]'
                  }`}
                >
                  {errors.pw ? <AlertCircle className="w-3.5 h-3.5 shrink-0" /> : null}
                  {errors.pw ||
                    (!pw
                      ? 'At least 8 characters, with letters and a number.'
                      : `${getPasswordStrengthLabel(score)} password`)}
                </div>
              </div>

              {/* Confirm Password */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="pw2" className="text-[14px] font-semibold">
                  Confirm password <span aria-hidden="true" className="text-[#A1281C]">*</span>
                </label>
                <div
                  className={`h-[50px] rounded-[10px] pl-3.5 pr-1.5 flex items-center gap-2 border transition-shadow ${
                    loading ? 'bg-[#F8F9FA]' : 'bg-white'
                  } ${
                    errors.pw2
                      ? 'border-[#B42318] shadow-[0_0_0_3px_rgba(180,35,24,0.10)]'
                      : 'border-[#D2D5DA] focus-within:border-[#A15A20]'
                  }`}
                >
                  <input
                    id="pw2"
                    name="pw2"
                    type={showPw2 ? 'text' : 'password'}
                    value={pw2}
                    onChange={(e) => {
                      setPw2(e.target.value)
                      clearFieldError('pw2')
                    }}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    required
                    disabled={loading}
                    className="flex-1 min-w-0 h-full border-0 outline-none bg-transparent text-[16px] text-[#1F1F1F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw2((v) => !v)}
                    aria-label={showPw2 ? 'Hide password' : 'Show password'}
                    className="w-10 h-10 rounded-[8px] text-[#5C5C5C] hover:bg-[#F8F9FA] inline-flex items-center justify-center cursor-pointer"
                  >
                    {showPw2 ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <div
                  className={`flex items-center gap-1.5 text-[13px] leading-[1.45] ${
                    errors.pw2 ? 'text-[#A1281C] font-semibold' : 'text-[#5C5C5C]'
                  }`}
                >
                  {errors.pw2 ? <AlertCircle className="w-3.5 h-3.5 shrink-0" /> : null}
                  {errors.pw2 || 'Must match the password above.'}
                </div>
              </div>

              {/* Terms */}
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={terms}
                  onClick={() => {
                    setTerms((v) => !v)
                    clearFieldError('terms')
                  }}
                  className="flex gap-3 items-start border-0 bg-transparent p-0 text-left cursor-pointer"
                >
                  <span
                    className="shrink-0 w-5 h-5 mt-0.5 rounded-[6px] inline-flex items-center justify-center border-2 transition-colors"
                    style={{
                      backgroundColor: terms ? '#A15A20' : '#FFFFFF',
                      borderColor: terms ? '#A15A20' : errors.terms ? '#B42318' : '#A3A3A3',
                    }}
                  >
                    {terms ? <Check className="w-3.5 h-3.5 text-white stroke-[3.5]" /> : null}
                  </span>
                  <span className="text-[14px] leading-[1.5] text-[#1F1F1F]">
                    I agree to the FENDOL Refer &amp; Earn{' '}
                    <span className="text-[#A15A20] font-bold underline">Terms &amp; Conditions</span>{' '}
                    and have read the{' '}
                    <span className="text-[#A15A20] font-bold underline">Privacy Policy</span>.{' '}
                    <span aria-hidden="true" className="text-[#A1281C]">*</span>
                  </span>
                </button>
                {errors.terms ? (
                  <div className="text-[13px] font-semibold text-[#A1281C] pl-8">
                    Please accept the Terms &amp; Conditions to continue.
                  </div>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="h-[52px] border-0 rounded-[12px] bg-[#A15A20] hover:bg-[#84481A] disabled:opacity-85 text-white text-[16px] font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
              >
                {loading ? <Loader2 className="w-[18px] h-[18px] animate-spin" /> : null}
                {loading ? 'Creating your account…' : 'Create account'}
              </button>

              <p className="m-0 text-[12px] leading-[1.5] text-[#5C5C5C] text-center">
                Fields marked <span className="text-[#A1281C]">*</span> are required. Your details
                are used to manage your agent account and pay your commissions.
              </p>
            </form>
          ) : status === 'verify_otp' || status === 'verifying' ? (
            <form onSubmit={handleVerifyOtp} noValidate className="flex flex-col gap-5 animate-fds-up">
              <button
                type="button"
                onClick={handleBackToRegister}
                disabled={verifying}
                className="self-start inline-flex items-center gap-1.5 border-0 bg-transparent p-0 text-[14px] font-bold text-[#A15A20] hover:text-[#84481A] cursor-pointer disabled:opacity-50"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to registration
              </button>

              <div className="flex flex-col items-center text-center gap-2.5">
                <div className="w-16 h-16 rounded-full bg-[#FCF6F1] border border-[#E0AE86] text-[#512728] flex items-center justify-center">
                  <Mail className="w-7 h-7" aria-hidden="true" />
                </div>
                <h2 className="m-0 text-[26px] font-extrabold tracking-[-0.01em]">
                  Verify your email
                </h2>
                <p className="m-0 text-[15px] leading-[1.6] text-[#5C5C5C] max-w-[380px]">
                  We sent a 6-digit verification code to{' '}
                  <b className="text-[#1F1F1F] break-all">{pendingEmail}</b>. Enter it below to
                  activate your agent account.
                </p>
              </div>

              {otpError ? (
                <div
                  role="alert"
                  className="flex gap-3 bg-[#FDECEA] border border-[#F1C2BC] rounded-[12px] px-3.5 py-3 animate-fds-up"
                >
                  <AlertCircle className="w-5 h-5 text-[#A1281C] shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="text-[13px] leading-[1.5] text-[#A1281C] font-semibold">
                    {otpError}
                  </span>
                </div>
              ) : null}

              {otpInfo ? (
                <div
                  role="status"
                  className="flex gap-3 bg-[#E6F4EC] border border-[#B7E1C8] rounded-[12px] px-3.5 py-3 animate-fds-up"
                >
                  <Check className="w-5 h-5 text-[#1E6B43] shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="text-[13px] leading-[1.5] text-[#1E6B43] font-semibold">
                    {otpInfo}
                  </span>
                </div>
              ) : null}

              <div className="flex flex-col gap-2">
                <label className="text-[14px] font-semibold text-center text-[#1F1F1F]">
                  6-digit verification code
                </label>
                <div className="flex justify-center gap-2 sm:gap-3">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpRefs.current[idx] = el
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                      maxLength={idx === 0 ? 6 : 1}
                      aria-label={`Verification code digit ${idx + 1}`}
                      value={digit}
                      disabled={verifying}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      onPaste={handleOtpPaste}
                      className={`w-11 h-14 sm:w-12 sm:h-14 rounded-[10px] text-center font-mono-code text-[22px] font-bold border outline-none transition-shadow ${
                        verifying ? 'bg-[#F8F9FA]' : 'bg-white'
                      } ${
                        otpError
                          ? 'border-[#B42318] shadow-[0_0_0_3px_rgba(180,35,24,0.10)]'
                          : 'border-[#D2D5DA] focus:border-[#A15A20] focus:shadow-[0_0_0_3px_rgba(161,90,32,0.12)]'
                      }`}
                    />
                  ))}
                </div>
                <p className="m-0 text-[12px] text-[#5C5C5C] text-center">
                  The code expires in 10 minutes. Check your spam folder if you don’t see it.
                </p>
              </div>

              <button
                type="submit"
                disabled={verifying || otpDigits.join('').length !== 6}
                className="h-[52px] border-0 rounded-[12px] bg-[#A15A20] hover:bg-[#84481A] disabled:opacity-60 text-white text-[16px] font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
              >
                {verifying ? <Loader2 className="w-[18px] h-[18px] animate-spin" /> : null}
                {verifying ? 'Verifying email…' : 'Verify email'}
              </button>

              <div className="flex flex-col items-center gap-2 pt-1 text-[13px] text-[#5C5C5C]">
                <span>Didn’t receive the code?</span>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resending || resendCooldown > 0 || verifying}
                  className="inline-flex items-center gap-1.5 border-0 bg-transparent p-0 text-[14px] font-bold text-[#A15A20] hover:text-[#84481A] disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                  {resending
                    ? 'Sending new code…'
                    : resendCooldown > 0
                      ? `Resend code in ${resendCooldown}s`
                      : 'Resend verification code'}
                </button>
              </div>
            </form>
          ) : (
            <div
              role="status"
              className="flex flex-col items-center text-center gap-[18px] py-6 animate-fds-up"
            >
              <div className="w-[72px] h-[72px] rounded-full bg-[#E6F4EC] text-[#1E6B43] flex items-center justify-center">
                <Check className="w-[34px] h-[34px] stroke-[2.4]" />
              </div>
              <div className="flex flex-col gap-2">
                <h2 className="m-0 text-[26px] font-extrabold">Email verified</h2>
                <p className="m-0 text-[15px] leading-[1.6] text-[#5C5C5C] max-w-[360px]">
                  {autoSignedIn
                    ? `Welcome, ${firstName}. Your account is verified and you’re signed in. Your referral link and code are ready.`
                    : `Welcome, ${firstName}. Your email is verified and your referral link and code are ready. Log in to access your dashboard.`}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <span className="font-mono-code text-[13px] font-semibold bg-[#F8F9FA] border border-[#E5E7EB] px-2.5 py-1.5 rounded-[8px]">
                  {issued.id}
                </span>
                <span className="font-mono-code text-[13px] font-semibold bg-[#FCF6F1] border border-dashed border-[#E0AE86] px-2.5 py-1.5 rounded-[8px] text-[#512728]">
                  {issued.code}
                </span>
              </div>
              <span className="text-[12px] text-[#5C5C5C]">
                Issued once, checked for uniqueness, and can’t be changed.
              </span>
              <Link
                href={autoSignedIn ? '/welcome' : '/login'}
                className="h-[52px] px-6 rounded-[12px] bg-[#A15A20] hover:bg-[#84481A] text-white inline-flex items-center gap-2 text-[16px] font-bold transition-colors"
              >
                {autoSignedIn ? 'See my referral details' : 'Log in to my account'}
                <ArrowRight className="w-[18px] h-[18px]" />
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

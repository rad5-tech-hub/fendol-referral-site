'use client'

import React, { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Bell, Building2, Lock, Shield, User } from 'lucide-react'
import { changePassword, updateBankDetails } from '@/api/account'
import { ApiError } from '@/api/client'
import { getAgentSettings, patchAgentSettings } from '@/api/portal'
import { useAgentSession } from '@/context/AgentSessionContext'
import type {
  AccountHistoryEntry,
  DeviceSessionRecord,
  NotificationPrefs,
  SecurityEventRecord,
} from '@/lib/server/store'
import { validatePasswordRule } from '@/lib/validation'

type SettingsTab = 'profile' | 'payout' | 'security' | 'notif'

const NIGERIAN_BANKS = [
  'Access Bank',
  'First Bank of Nigeria',
  'GTBank',
  'UBA',
  'Zenith Bank',
]

function SettingsContent() {
  const searchParams = useSearchParams()
  const { agent, updateAgentProfile, payoutAccount, setPayoutAccount, flash } = useAgentSession()

  const initialTab = (searchParams.get('tab') as SettingsTab) || 'profile'
  const [tab, setTab] = useState<SettingsTab>(
    ['profile', 'payout', 'security', 'notif'].includes(initialTab) ? initialTab : 'profile'
  )

  useEffect(() => {
    const qTab = searchParams.get('tab') as SettingsTab | null
    if (qTab && ['profile', 'payout', 'security', 'notif'].includes(qTab)) {
      setTab(qTab)
    }
  }, [searchParams])

  // Profile state
  const [name, setName] = useState(agent.fullname)
  const [email, setEmail] = useState(agent.email)
  const [phone, setPhone] = useState(agent.phoneNumber)

  // Payout state
  const [editingPayout, setEditingPayout] = useState(false)
  const [newBank, setNewBank] = useState('Zenith Bank')
  const [newNum, setNewNum] = useState('')
  const [payoutPw, setPayoutPw] = useState('')
  const [payoutPwErr, setPayoutPwErr] = useState('')
  const [otpStep, setOtpStep] = useState(false)
  const [potp, setPotp] = useState('')
  const [potpBad, setPotpBad] = useState(false)
  const [acctHist, setAcctHist] = useState<AccountHistoryEntry[]>([
    { t: 'GTBank (••••••4417) verified for payouts', when: 'Tue 3 Nov 2026' },
    { t: 'Initial payout account added', when: 'Fri 4 Sep 2026' },
  ])

  // Security state
  const [phoneVerified, setPhoneVerified] = useState(false)
  const [cp, setCp] = useState('')
  const [np, setNp] = useState('')
  const [np2, setNp2] = useState('')
  const [pwErr, setPwErr] = useState<{ cp?: string; np?: string; np2?: string }>({})
  const [sessions, setSessions] = useState<DeviceSessionRecord[]>([
    { id: 'current', dev: 'Chrome on Windows', where: 'Lagos, NG · Active now', current: true },
    { id: 'android', dev: 'Chrome on Android', where: 'Lagos, NG · Yesterday', current: false },
    { id: 'ipad', dev: 'Safari on iPad', where: 'Ibadan, NG · 11 Nov 2026', current: false },
  ])
  const [secLog, setSecLog] = useState<SecurityEventRecord[]>([
    { t: 'Successful login (Chrome on Windows)', when: 'Today, 08:52', ref: 'SEC-9412' },
    { t: 'Payout account verified', when: 'Tue 3 Nov 2026', ref: 'SEC-9104' },
    { t: 'Account created', when: 'Wed 3 Jun 2026', ref: 'SEC-4012' },
  ])

  // Notification preferences
  const [prefs, setPrefs] = useState<NotificationPrefs>({
    ref: [true, true, false],
    conf: [true, true, false],
    window: [true, true, true],
    news: [true, false, false],
  })

  useEffect(() => {
    const controller = new AbortController()
    getAgentSettings(controller.signal)
      .then((res) => {
        setName(res.agent.fullname)
        setEmail(res.agent.email)
        setPhone(res.agent.phoneNumber)
        setAcctHist(res.acctHistory)
        setPhoneVerified(res.phoneVerified)
        setSessions(res.sessions)
        setSecLog(res.secLog)
        setPrefs(res.prefs)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  const profileDirty =
    name.trim() !== agent.fullname ||
    email.trim() !== agent.email ||
    phone.trim() !== agent.phoneNumber

  const lookupReady = /^\d{10}$/.test(newNum)

  const handleSaveProfile = async () => {
    try {
      const res = await patchAgentSettings({
        action: 'update_profile',
        fullname: name.trim(),
        email: email.trim(),
        phoneNumber: phone.trim(),
      })
      updateAgentProfile(res.agent)
      flash('Profile updated', 'Your contact details have been saved.')
    } catch {
      flash('Could not save profile', undefined, 'err')
    }
  }

  const handleSavePayout = async () => {
    if (!lookupReady || !payoutPw) return
    setPayoutPwErr('')

    if (!otpStep) {
      try {
        await updateBankDetails({
          password: payoutPw,
          bankName: newBank,
          accountName: agent.fullname.toUpperCase(),
          accountNumber: newNum,
        })
      } catch (err) {
        if (err instanceof ApiError && err.code === 'INVALID_PASSWORD') {
          setPayoutPwErr('That password isn’t correct.')
          return
        }
      }
      setOtpStep(true)
      return
    }

    if (potp !== '482915') {
      setPotpBad(true)
      return
    }

    try {
      const res = await patchAgentSettings({
        action: 'update_payout',
        bankName: newBank,
        accountName: agent.fullname,
        accountNumber: newNum,
      })
      setPayoutAccount(res.payoutAccount)
      setAcctHist(res.acctHistory)
      setSecLog(res.secLog)
      setEditingPayout(false)
      setOtpStep(false)
      setNewNum('')
      setPayoutPw('')
      setPotp('')
      flash(
        'Payout account updated',
        `${res.payoutAccount.bankName} (${res.payoutAccount.accountNumberMasked}) is pending verification.`
      )
    } catch {
      flash('Could not update payout account', undefined, 'err')
    }
  }

  const handleChangePassword = async () => {
    const nextErr: { cp?: string; np?: string; np2?: string } = {}
    if (!cp) nextErr.cp = 'Enter your current password.'
    const ruleErr = validatePasswordRule(np)
    if (ruleErr) nextErr.np = ruleErr
    if (!np2 || np2 !== np) nextErr.np2 = 'Passwords don’t match.'
    if (Object.keys(nextErr).length > 0) {
      setPwErr(nextErr)
      return
    }

    try {
      await changePassword({ currentPassword: cp, newPassword: np })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INVALID_PASSWORD') {
        setPwErr({ cp: 'Current password is incorrect.' })
        return
      }
    }

    const res = await patchAgentSettings({ action: 'log_password_change' }).catch(() => null)
    if (res) setSecLog(res.secLog)
    setCp('')
    setNp('')
    setNp2('')
    setPwErr({})
    flash('Password updated', 'A security notification has been sent and recorded.')
  }

  const handleVerifyPhone = async () => {
    try {
      const res = await patchAgentSettings({ action: 'verify_phone' })
      setPhoneVerified(res.phoneVerified)
      setSecLog(res.secLog)
      flash('Phone verified', `+234 ${agent.phoneNumber} is now verified.`)
    } catch {
      flash('Verification failed', undefined, 'err')
    }
  }

  const handleSignOutDevice = async (deviceId: string, devName: string) => {
    try {
      const res = await patchAgentSettings({ action: 'sign_out_device', deviceId })
      setSessions(res.sessions)
      flash('Device signed out', `${devName} has been signed out.`)
    } catch {
      flash('Could not sign out device', undefined, 'err')
    }
  }

  const handleSignOutOthers = async () => {
    try {
      const res = await patchAgentSettings({ action: 'sign_out_others' })
      setSessions(res.sessions)
      setSecLog(res.secLog)
      flash('Signed out of other devices', 'Only this device remains active.')
    } catch {
      flash('Could not sign out other devices', undefined, 'err')
    }
  }

  const handleTogglePref = async (key: keyof NotificationPrefs, col: number) => {
    const nextPrefs: NotificationPrefs = {
      ...prefs,
      [key]: prefs[key].map((v, idx) => (idx === col ? !v : v)) as [boolean, boolean, boolean],
    }
    setPrefs(nextPrefs)
    try {
      await patchAgentSettings({ action: 'update_prefs', prefs: nextPrefs })
      flash('Preference saved')
    } catch {
      flash('Could not save preference', undefined, 'err')
    }
  }

  const tabs: {
    key: SettingsTab
    label: string
    Icon: React.ComponentType<{ className?: string }>
  }[] = [
    { key: 'profile', label: 'My profile', Icon: User },
    { key: 'payout', label: 'Payout details', Icon: Building2 },
    { key: 'security', label: 'Security', Icon: Shield },
    { key: 'notif', label: 'Notification preferences', Icon: Bell },
  ]

  const otherSessions = sessions.filter((d) => !d.current)

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[28px] leading-9 font-bold tracking-[-0.01em]">
          Profile &amp; settings
        </h1>
        <p className="m-0 text-[15px] text-[#5C5C5C]">
          Manage your details, payout account, security and notifications.
        </p>
      </div>

      <div className="flex flex-wrap gap-5 items-start">
        <nav
          aria-label="Settings sections"
          className="w-full md:w-[240px] shrink-0 bg-white border border-[#E5E7EB] rounded-[16px] p-2 flex md:flex-col gap-1 overflow-x-auto"
        >
          {tabs.map((t) => {
            const Icon = t.Icon
            const on = tab === t.key
            return (
              <button
                key={t.key}
                type="button"
                aria-current={on ? 'page' : undefined}
                onClick={() => setTab(t.key)}
                className={`h-11 px-3 rounded-[10px] border-0 flex items-center gap-2.5 text-[14px] whitespace-nowrap cursor-pointer transition-colors ${
                  on
                    ? 'bg-[#F6E8DC] text-[#512728] font-bold'
                    : 'bg-transparent text-[#3A3A3A] font-semibold hover:bg-[#F8F9FA]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                {t.label}
              </button>
            )
          })}
        </nav>

        <div className="flex-1 basis-[540px] min-w-0 flex flex-col gap-5">
          {tab === 'profile' ? (
            <section className="bg-white border border-[#E5E7EB] rounded-[16px] p-6 sm:p-[26px] flex flex-col gap-[22px]">
              <div className="flex items-center gap-4">
                <span className="w-16 h-16 rounded-full bg-[#512728] text-white text-[22px] font-bold flex items-center justify-center shrink-0">
                  {agent.initials}
                </span>
                <div>
                  <div className="text-[18px] font-bold">{agent.fullname}</div>
                  <div className="text-[13px] text-[#5C5C5C]">
                    Agent since {agent.joinedDate} ·{' '}
                    <span className="text-[#1E6B43] font-bold">{agent.status}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="prof-name" className="text-[14px] font-semibold">
                    Full name
                  </label>
                  <div className="h-[46px] border border-[#D2D5DA] rounded-[10px] px-3 flex items-center bg-white">
                    <input
                      id="prof-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="flex-1 min-w-0 border-0 outline-none text-[15px] bg-transparent"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="prof-email" className="text-[14px] font-semibold">
                    Email address
                  </label>
                  <div className="h-[46px] border border-[#D2D5DA] rounded-[10px] px-3 flex items-center gap-2 bg-white">
                    <input
                      id="prof-email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="flex-1 min-w-0 border-0 outline-none text-[15px] bg-transparent"
                    />
                    <span className="text-[11px] font-bold bg-[#E6F4EC] text-[#1E6B43] px-2 py-0.5 rounded-[5px]">
                      Verified
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label htmlFor="prof-phone" className="text-[14px] font-semibold">
                    Phone number
                  </label>
                  <div className="h-[46px] border border-[#D2D5DA] rounded-[10px] px-3 flex items-center gap-2 bg-white">
                    <span className="font-semibold text-[#3A3A3A] pr-2 border-r border-[#E5E7EB]">
                      +234
                    </span>
                    <input
                      id="prof-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="flex-1 min-w-0 border-0 outline-none text-[15px] bg-transparent"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-[18px] border-t border-[#F0F1F3]">
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] text-[#5C5C5C]">Agent ID</span>
                  <b className="font-mono-code text-[14px]">{agent.agentId}</b>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] text-[#5C5C5C]">Referral code</span>
                  <b className="font-mono-code text-[14px]">{agent.referralCode}</b>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] text-[#5C5C5C]">Referral link</span>
                  <b className="font-mono-code text-[13px] break-all">{agent.referralLink}</b>
                </div>
              </div>

              <p className="m-0 text-[12px] text-[#5C5C5C]">
                Your Agent ID, referral code and link are assigned by FENDOL and can’t be changed.
              </p>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={!profileDirty}
                  onClick={() => {
                    setName(agent.fullname)
                    setEmail(agent.email)
                    setPhone(agent.phoneNumber)
                  }}
                  className="h-11 px-4 rounded-[10px] border border-[#D2D5DA] bg-white disabled:opacity-45 text-[14px] font-bold cursor-pointer"
                >
                  Discard changes
                </button>
                <button
                  type="button"
                  disabled={!profileDirty}
                  onClick={() => void handleSaveProfile()}
                  className="h-11 px-5 rounded-[10px] border-0 bg-[#A15A20] hover:bg-[#84481A] disabled:bg-[#D2D5DA] text-white text-[14px] font-bold cursor-pointer"
                >
                  Save changes
                </button>
              </div>
            </section>
          ) : null}

          {tab === 'payout' ? (
            <section className="bg-white border border-[#E5E7EB] rounded-[16px] p-6 sm:p-[26px] flex flex-col gap-5">
              <div>
                <h2 className="m-0 text-[20px] font-bold">Payout account</h2>
                <p className="m-0 mt-1 text-[14px] text-[#5C5C5C]">
                  Approved withdrawals are paid to this account by bank transfer.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 border border-[#E5E7EB] rounded-[16px] p-[18px] bg-[#F8F9FA]">
                <span className="shrink-0 w-[52px] h-[52px] rounded-[14px] bg-white border border-[#E5E7EB] text-[#512728] flex items-center justify-center">
                  <Building2 className="w-6 h-6" />
                </span>
                <dl className="flex-1 basis-[260px] m-0 grid grid-cols-[minmax(96px,130px)_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[14px]">
                  <dt className="text-[#5C5C5C]">Bank</dt>
                  <dd className="m-0 font-bold">{payoutAccount.bankName}</dd>
                  <dt className="text-[#5C5C5C]">Account name</dt>
                  <dd className="m-0 font-bold">{payoutAccount.accountName}</dd>
                  <dt className="text-[#5C5C5C]">Account number</dt>
                  <dd className="m-0 font-bold font-mono-code">
                    {payoutAccount.accountNumberMasked}
                  </dd>
                </dl>
                <span
                  className={`inline-flex items-center h-[26px] px-2.5 rounded-[6px] text-[12px] font-bold ${
                    payoutAccount.status === 'Verified'
                      ? 'bg-[#E6F4EC] text-[#1E6B43]'
                      : 'bg-[#FFF6E0] text-[#7A4B00]'
                  }`}
                >
                  {payoutAccount.status}
                </span>
              </div>

              {!editingPayout ? (
                <button
                  type="button"
                  onClick={() => setEditingPayout(true)}
                  className="self-start h-11 px-4 rounded-[10px] border border-[#D2D5DA] bg-white hover:bg-[#F8F9FA] text-[14px] font-bold cursor-pointer"
                >
                  Change payout account
                </button>
              ) : (
                <div className="border border-[#EDCFB6] bg-[#FFFBF7] rounded-[16px] p-5 flex flex-col gap-3.5 animate-fds-up">
                  <b className="text-[16px]">New payout account</b>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <label className="flex flex-col gap-1.5 text-[14px] font-semibold">
                      Bank name
                      <select
                        value={newBank}
                        onChange={(e) => setNewBank(e.target.value)}
                        className="h-[46px] border border-[#D2D5DA] rounded-[10px] px-2.5 text-[15px] bg-white"
                      >
                        {NIGERIAN_BANKS.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1.5 text-[14px] font-semibold">
                      Account number
                      <input
                        value={newNum}
                        onChange={(e) => setNewNum(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        inputMode="numeric"
                        maxLength={10}
                        placeholder="0123456789"
                        className="h-[46px] border border-[#D2D5DA] rounded-[10px] px-3 text-[15px] font-mono-code bg-white"
                      />
                    </label>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-[14px] font-semibold">Account name</span>
                    <div
                      className={`h-[46px] rounded-[10px] px-3 flex items-center text-[14px] font-semibold border ${
                        lookupReady
                          ? 'bg-[#E6F4EC] border-[#BFE0CC] text-[#1E6B43]'
                          : 'bg-[#F8F9FA] border-[#E5E7EB] text-[#5C5C5C]'
                      }`}
                    >
                      {lookupReady
                        ? `${agent.fullname.toUpperCase()} · Verified via bank lookup`
                        : 'Enter a 10-digit NUBAN account number to look up name'}
                    </div>
                  </div>

                  <label className="flex flex-col gap-1.5 text-[14px] font-semibold">
                    Confirm with your password
                    <input
                      type="password"
                      value={payoutPw}
                      onChange={(e) => {
                        setPayoutPw(e.target.value)
                        setPayoutPwErr('')
                      }}
                      autoComplete="current-password"
                      placeholder="Your current password"
                      className="h-[46px] border border-[#D2D5DA] rounded-[10px] px-3 text-[15px] bg-white"
                    />
                  </label>
                  {payoutPwErr ? (
                    <span className="text-[13px] font-semibold text-[#A1281C]">{payoutPwErr}</span>
                  ) : null}

                  <div role="note" className="flex gap-2.5 text-[13px] leading-[1.5] text-[#3A3A3A]">
                    <Shield className="w-4 h-4 text-[#5C5C5C] shrink-0 mt-0.5" />
                    <span>
                      For your security, this change needs your password. It creates an audit
                      record that FENDOL can see, and we’ll email you to confirm.
                    </span>
                  </div>

                  {otpStep ? (
                    <div className="flex flex-col gap-1.5 bg-white border border-[#EDCFB6] rounded-[12px] p-3.5">
                      <label htmlFor="pay-otp" className="text-[14px] font-semibold">
                        Enter the 6-digit code sent to +234 803 ••• 7765
                      </label>
                      <input
                        id="pay-otp"
                        inputMode="numeric"
                        maxLength={6}
                        value={potp}
                        onChange={(e) => {
                          setPotp(e.target.value.replace(/\D/g, '').slice(0, 6))
                          setPotpBad(false)
                        }}
                        className="h-[46px] border border-[#D2D5DA] rounded-[10px] px-3 text-[20px] tracking-[0.35em] font-mono-code max-w-[220px]"
                      />
                      {potpBad ? (
                        <span className="text-[13px] font-semibold text-[#A1281C]">
                          That code isn’t right.
                        </span>
                      ) : null}
                      <span className="text-[12px] text-[#5C5C5C]">Verification code: 482915</span>
                    </div>
                  ) : null}

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPayout(false)
                        setOtpStep(false)
                        setPayoutPw('')
                        setPotp('')
                      }}
                      className="h-11 px-4 rounded-[10px] border border-[#D2D5DA] bg-white text-[14px] font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!lookupReady || !payoutPw}
                      onClick={() => void handleSavePayout()}
                      className="h-11 px-5 rounded-[10px] border-0 bg-[#A15A20] hover:bg-[#84481A] disabled:bg-[#D2D5DA] text-white text-[14px] font-bold cursor-pointer"
                    >
                      {otpStep ? 'Verify & save account' : 'Continue'}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
                  Change history
                </span>
                {acctHist.map((h) => (
                  <div
                    key={h.t + h.when}
                    className="flex justify-between gap-3 text-[13px] py-2.5 border-b border-[#F0F1F3] last:border-b-0"
                  >
                    <span>{h.t}</span>
                    <span className="text-[#5C5C5C] whitespace-nowrap">{h.when}</span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {tab === 'security' ? (
            <section className="bg-white border border-[#E5E7EB] rounded-[16px] p-6 sm:p-[26px] flex flex-col gap-[18px]">
              <h2 className="m-0 text-[20px] font-bold">Security</h2>

              <div className="flex flex-col border border-[#E5E7EB] rounded-[14px] overflow-hidden">
                <div className="flex items-center gap-3.5 p-4 border-b border-[#F0F1F3]">
                  <div className="flex-1">
                    <b className="text-[15px]">Email address</b>
                    <div className="text-[13px] text-[#5C5C5C]">{agent.email}</div>
                  </div>
                  <span className="inline-flex items-center h-[26px] px-2.5 rounded-[6px] text-[12px] font-bold bg-[#E6F4EC] text-[#1E6B43]">
                    Verified
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3.5 p-4">
                  <div className="flex-1 basis-[240px]">
                    <b className="text-[15px]">Phone number</b>
                    <div className="text-[13px] text-[#5C5C5C]">
                      +234 {agent.phoneNumber} · verification is optional
                    </div>
                  </div>
                  {phoneVerified ? (
                    <span className="inline-flex items-center h-[26px] px-2.5 rounded-[6px] text-[12px] font-bold bg-[#E6F4EC] text-[#1E6B43]">
                      Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleVerifyPhone()}
                      className="h-10 px-3.5 rounded-[10px] border border-[#D2D5DA] bg-white text-[14px] font-bold cursor-pointer"
                    >
                      Verify with a code
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-1.5">
                <b className="text-[16px]">Change password</b>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="flex flex-col gap-1.5 text-[14px] font-semibold">
                    Current password
                    <input
                      type="password"
                      value={cp}
                      onChange={(e) => {
                        setCp(e.target.value)
                        setPwErr((p) => ({ ...p, cp: '' }))
                      }}
                      autoComplete="current-password"
                      className="h-[46px] border border-[#D2D5DA] rounded-[10px] px-3 text-[15px]"
                    />
                    {pwErr.cp ? (
                      <span className="text-[12px] font-semibold text-[#A1281C]">{pwErr.cp}</span>
                    ) : null}
                  </label>
                  <label className="flex flex-col gap-1.5 text-[14px] font-semibold">
                    New password
                    <input
                      type="password"
                      value={np}
                      onChange={(e) => {
                        setNp(e.target.value)
                        setPwErr((p) => ({ ...p, np: '' }))
                      }}
                      autoComplete="new-password"
                      className="h-[46px] border border-[#D2D5DA] rounded-[10px] px-3 text-[15px]"
                    />
                    {pwErr.np ? (
                      <span className="text-[12px] font-semibold text-[#A1281C]">{pwErr.np}</span>
                    ) : null}
                  </label>
                  <label className="flex flex-col gap-1.5 text-[14px] font-semibold">
                    Confirm new password
                    <input
                      type="password"
                      value={np2}
                      onChange={(e) => {
                        setNp2(e.target.value)
                        setPwErr((p) => ({ ...p, np2: '' }))
                      }}
                      autoComplete="new-password"
                      className="h-[46px] border border-[#D2D5DA] rounded-[10px] px-3 text-[15px]"
                    />
                    {pwErr.np2 ? (
                      <span className="text-[12px] font-semibold text-[#A1281C]">{pwErr.np2}</span>
                    ) : null}
                  </label>
                </div>
                <span className="text-[12px] text-[#5C5C5C]">
                  At least 8 characters, including a letter and a number.
                </span>
                <button
                  type="button"
                  onClick={() => void handleChangePassword()}
                  className="self-start h-11 px-4 rounded-[10px] border-0 bg-[#A15A20] hover:bg-[#84481A] text-white text-[14px] font-bold cursor-pointer"
                >
                  Update password
                </button>
              </div>

              <div className="flex flex-col gap-2 pt-1.5">
                <b className="text-[16px]">Signed-in devices</b>
                {sessions.map((d) => (
                  <div
                    key={d.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5 border-b border-[#F0F1F3] text-[14px]"
                  >
                    <b className="flex-1 basis-[200px]">{d.dev}</b>
                    <span className="text-[#5C5C5C]">{d.where}</span>
                    {d.current ? (
                      <span className="text-[12px] font-bold text-[#1E6B43]">This device</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleSignOutDevice(d.id, d.dev)}
                        className="h-9 px-3 rounded-[9px] border border-[#F1C2BC] bg-white text-[#A1281C] text-[13px] font-bold cursor-pointer"
                      >
                        Sign out
                      </button>
                    )}
                  </div>
                ))}
                {otherSessions.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => void handleSignOutOthers()}
                    className="self-start h-10 px-1 border-0 bg-transparent text-[#A1281C] text-[14px] font-bold cursor-pointer"
                  >
                    Sign out of all other devices
                  </button>
                ) : (
                  <span className="text-[13px] text-[#1E6B43] font-semibold">
                    Only this device is signed in.
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-2 pt-1.5">
                <b className="text-[16px]">Recent security activity</b>
                {secLog.map((l) => (
                  <div
                    key={l.ref + l.t}
                    className="flex flex-wrap gap-x-3.5 gap-y-1 py-2.5 border-b border-[#F0F1F3] last:border-b-0 text-[14px]"
                  >
                    <b className="flex-1 basis-[240px]">{l.t}</b>
                    <span className="text-[#5C5C5C]">{l.when}</span>
                    <span className="font-mono-code text-[12px] text-[#5C5C5C]">{l.ref}</span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {tab === 'notif' ? (
            <section className="bg-white border border-[#E5E7EB] rounded-[16px] overflow-hidden">
              <div className="px-6 py-[22px] border-b border-[#F0F1F3]">
                <h2 className="m-0 text-[20px] font-bold">Notification preferences</h2>
                <p className="m-0 mt-1 text-[14px] text-[#5C5C5C]">
                  Important money and security updates are always sent. You can choose how you get
                  everything else.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-[14px]">
                  <thead>
                    <tr className="bg-[#F8F9FA] text-left">
                      <th scope="col" className="px-6 py-3 text-[12px] font-bold text-[#5C5C5C]">
                        Update
                      </th>
                      <th
                        scope="col"
                        className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C] text-center w-[110px]"
                      >
                        In-app
                      </th>
                      <th
                        scope="col"
                        className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C] text-center w-[110px]"
                      >
                        Email
                      </th>
                      <th
                        scope="col"
                        className="px-6 py-3 text-[12px] font-bold text-[#5C5C5C] text-center w-[110px]"
                      >
                        SMS
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={4} className="px-6 pt-3.5 pb-2 border-t border-[#E5E7EB]">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-[0.06em] bg-[#E6F4EC] text-[#1E6B43] px-2 py-0.5 rounded-[5px]">
                            Required
                          </span>
                          <span className="text-[13px] text-[#5C5C5C]">
                            Always sent so you never miss a payout or security alert
                          </span>
                        </div>
                      </td>
                    </tr>
                    {[
                      { t: 'Withdrawals & payouts', d: 'Requests submitted, approved, paid or rejected' },
                      { t: 'Commission reversals', d: 'When a refunded order creates a reversal entry' },
                      { t: 'Security & payout account', d: 'Password changes and bank account updates' },
                    ].map((row) => (
                      <tr key={row.t} className="border-t border-[#F0F1F3]">
                        <td className="px-6 py-3">
                          <b>{row.t}</b>
                          <div className="text-[13px] text-[#5C5C5C]">{row.d}</div>
                        </td>
                        {[0, 1, 2].map((col) => (
                          <td key={col} className="px-3 py-3 text-center">
                            <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#1E6B43] bg-[#E6F4EC] px-2 py-1 rounded-[6px]">
                              <Lock className="w-3 h-3" />
                              Always on
                            </span>
                          </td>
                        ))}
                      </tr>
                    ))}

                    <tr>
                      <td colSpan={4} className="px-6 pt-4 pb-2 border-t border-[#E5E7EB]">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-[0.06em] bg-[#F2F3F5] text-[#3A3A3A] px-2 py-0.5 rounded-[5px]">
                            Optional
                          </span>
                          <span className="text-[13px] text-[#5C5C5C]">
                            Choose which channels you prefer
                          </span>
                        </div>
                      </td>
                    </tr>
                    {(
                      [
                        { k: 'ref', t: 'New referral recorded', d: 'When a customer buys with your link or code' },
                        { k: 'conf', t: 'Commission confirmed', d: 'When a pending commission becomes available' },
                        { k: 'window', t: 'Withdrawal window reminders', d: 'When the Mon–Wed withdrawal window opens' },
                        { k: 'news', t: 'Programme updates & tips', d: 'Seasonal fish offers and sharing tips' },
                      ] as const
                    ).map((row) => (
                      <tr key={row.k} className="border-t border-[#F0F1F3]">
                        <td className="px-6 py-3">
                          <b>{row.t}</b>
                          <div className="text-[13px] text-[#5C5C5C]">{row.d}</div>
                        </td>
                        {[0, 1, 2].map((col) => {
                          const on = prefs[row.k][col]
                          return (
                            <td key={col} className="px-3 py-3 text-center">
                              <button
                                type="button"
                                role="switch"
                                aria-checked={on}
                                aria-label={`${row.t} channel ${col + 1}`}
                                onClick={() => void handleTogglePref(row.k, col)}
                                className={`w-11 h-6 rounded-full p-0.5 border-0 cursor-pointer inline-flex items-center transition-colors ${
                                  on ? 'bg-[#A15A20] justify-end' : 'bg-[#D2D5DA] justify-start'
                                }`}
                              >
                                <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                              </button>
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </>
  )
}

export default function AgentSettingsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-[14px] text-[#5C5C5C]">Loading settings…</div>}>
      <SettingsContent />
    </Suspense>
  )
}

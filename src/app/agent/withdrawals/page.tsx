'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { AlertCircle, Building2, Calendar, Check, Clock, Loader2, X } from 'lucide-react'
import { ApiError } from '@/api/client'
import {
  getAgentWithdrawals,
  setWithdrawalWindowMode,
  submitWithdrawalRequest,
  updateWithdrawalStatus,
  type WithdrawalsResponse,
} from '@/api/portal'
import { useAgentSession } from '@/context/AgentSessionContext'
import {
  computeBalances,
  SAMPLE_WITHDRAWALS,
  type WithdrawalRecord,
  type WithdrawalStatus,
} from '@/lib/fendol-data'
import { formatNgn } from '@/lib/validation'
import { StatusBadge } from '@/components/StatusBadge'

const MIN_WITHDRAWAL = 5000
const MAX_WITHDRAWAL = 250000

export default function AgentWithdrawalsPage() {
  const { payoutAccount, flash, refreshUnreadCount } = useAgentSession()
  const [data, setData] = useState<WithdrawalsResponse | null>(null)
  const [amtStr, setAmtStr] = useState('25,000.00')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [ack, setAck] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [activeCard, setActiveCard] = useState<WithdrawalRecord | null>(null)
  const [updatingStatus, setUpdatingStatus] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    getAgentWithdrawals(controller.signal)
      .then((res) => {
        setData(res)
        if (res.activeRequest) {
          setActiveCard(res.activeRequest)
        }
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  const fb = computeBalances()
  const B = data?.balances ?? {
    available: fb.available,
    pending: fb.pending,
    confirmedUnpaid: fb.confirmedUnpaid,
    reversal: fb.reversal,
    inFlight: fb.inFlight,
    withdrawn: fb.withdrawn,
  }
  const windowMode = data?.windowMode ?? 'open'
  const history = data?.history ?? SAMPLE_WITHDRAWALS
  const account = data?.payoutAccount ?? payoutAccount
  const closed = windowMode === 'closed'

  const parsedAmt = Number(amtStr.replace(/[^0-9.]/g, '')) || 0

  const amtError = useMemo(() => {
    if (closed) {
      return 'The withdrawal window is currently closed. Opens Mon 23 Nov 2026 at 09:00 WAT.'
    }
    if (!amtStr.trim() || parsedAmt <= 0) return 'Enter an amount to withdraw.'
    if (parsedAmt < MIN_WITHDRAWAL) return `Minimum withdrawal is ${formatNgn(MIN_WITHDRAWAL)}.`
    if (parsedAmt > B.available) {
      return `Exceeds your available balance of ${formatNgn(B.available)}. Pending commission isn’t included.`
    }
    if (parsedAmt > MAX_WITHDRAWAL) {
      return `Maximum single withdrawal is ${formatNgn(MAX_WITHDRAWAL)}.`
    }
    return ''
  }, [closed, amtStr, parsedAmt, B.available])

  const cantSubmit = closed || Boolean(amtError) || submitting

  const handleToggleWindow = async (mode: 'open' | 'closed') => {
    setData((prev) => (prev ? { ...prev, windowMode: mode } : prev))
    try {
      await setWithdrawalWindowMode(mode)
    } catch {
      // Ignore transient error
    }
  }

  const handleConfirmSubmit = async () => {
    if (!ack || submitting) return
    setSubmitting(true)
    try {
      const res = await submitWithdrawalRequest(parsedAmt)
      setConfirmOpen(false)
      setAck(false)
      setActiveCard(res.request)
      setData((prev) =>
        prev
          ? {
              ...prev,
              balances: res.balances,
              activeRequest: res.request,
              history: res.history,
            }
          : prev
      )
      await refreshUnreadCount()
      flash(
        'Withdrawal request submitted',
        `${res.request.ref} for ${formatNgn(res.request.amt)} is now with FENDOL Finance.`
      )
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to submit withdrawal request.'
      flash('Withdrawal failed', msg, 'err')
    } finally {
      setSubmitting(false)
    }
  }

  const handleLifecycleChange = async (nextStatus: WithdrawalStatus) => {
    if (!activeCard || updatingStatus) return
    setUpdatingStatus(true)
    try {
      const res = await updateWithdrawalStatus(activeCard.ref, nextStatus)
      setActiveCard(res.request)
      setData((prev) =>
        prev
          ? {
              ...prev,
              balances: res.balances,
              activeRequest:
                nextStatus === 'Pending' || nextStatus === 'Approved' ? res.request : null,
              history: res.history,
            }
          : prev
      )
      await refreshUnreadCount()
      flash(`Request ${nextStatus.toLowerCase()}`, res.request.note)
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to update status.'
      flash('Update failed', msg, 'err')
    } finally {
      setUpdatingStatus(false)
    }
  }

  const weekDays = [
    { n: 'Mon', d: '16', open: true, today: false },
    { n: 'Tue', d: '17', open: true, today: true },
    { n: 'Wed', d: '18', open: true, today: false },
    { n: 'Thu', d: '19', open: false, today: false },
    { n: 'Fri', d: '20', pay: true, open: false, today: false },
    { n: 'Sat', d: '21', open: false, today: false },
    { n: 'Sun', d: '22', open: false, today: false },
  ]

  return (
    <>
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[28px] leading-9 font-bold tracking-[-0.01em]">Withdrawals</h1>
          <p className="m-0 text-[15px] text-[#5C5C5C]">
            Withdraw confirmed earnings to your bank account on FENDOL’s withdrawal days.
          </p>
        </div>

        <div
          role="group"
          aria-label="Window schedule toggle"
          className="inline-flex p-1 bg-white border border-[#E5E7EB] rounded-[12px] gap-1"
        >
          <button
            type="button"
            onClick={() => void handleToggleWindow('open')}
            className={`h-8 px-3 rounded-[8px] border-0 text-[12px] font-bold cursor-pointer ${
              windowMode === 'open' ? 'bg-[#512728] text-white' : 'bg-[#F2F3F5] text-[#3A3A3A]'
            }`}
          >
            Window open
          </button>
          <button
            type="button"
            onClick={() => void handleToggleWindow('closed')}
            className={`h-8 px-3 rounded-[8px] border-0 text-[12px] font-bold cursor-pointer ${
              windowMode === 'closed' ? 'bg-[#512728] text-white' : 'bg-[#F2F3F5] text-[#3A3A3A]'
            }`}
          >
            Window closed
          </button>
        </div>
      </div>

      {/* Window Status Banner */}
      <div
        role="note"
        className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[14px] px-[18px] py-3.5 border ${
          closed ? 'bg-[#FFF6E0] border-[#F3DFA8]' : 'bg-[#E6F4EC] border-[#BFE0CC]'
        }`}
      >
        <span
          className="shrink-0 w-9 h-9 rounded-[10px] bg-white flex items-center justify-center"
          style={{ color: closed ? '#7A4B00' : '#1E6B43' }}
        >
          {closed ? (
            <Clock className="w-[18px] h-[18px]" />
          ) : (
            <Calendar className="w-[18px] h-[18px]" />
          )}
        </span>
        <div className="flex-1 basis-[360px] flex flex-col gap-0.5">
          <b className="text-[15px]" style={{ color: closed ? '#7A4B00' : '#1E6B43' }}>
            {closed ? 'Withdrawal window is closed' : 'The withdrawal window is open'}
          </b>
          <span className="text-[14px] text-[#1F1F1F]">
            {closed
              ? 'Next window opens Mon 23 Nov 2026 at 09:00 WAT and closes Wed 25 Nov at 17:00 WAT.'
              : 'Requests close Wed 18 Nov 2026 at 17:00 WAT. Approved requests are paid by Fri 20 Nov 2026.'}
          </span>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#512728] text-white border border-[#512728] rounded-[16px] p-5 flex flex-col gap-2.5">
          <span className="text-[12px] font-bold tracking-[0.06em] uppercase opacity-85">
            Available to withdraw
          </span>
          <span className="font-display text-[30px] leading-[1.15] font-semibold tabular-nums">
            {formatNgn(B.available)}
          </span>
          <span className="text-[13px] opacity-85">
            {B.inFlight > 0
              ? `${formatNgn(B.inFlight)} held in active request`
              : 'Ready for payout now'}
          </span>
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-[16px] p-5 flex flex-col gap-2.5">
          <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
            Pending commission
          </span>
          <span className="font-display text-[28px] leading-[1.15] font-semibold tabular-nums">
            {formatNgn(B.pending)}
          </span>
          <span className="text-[13px] text-[#5C5C5C]">Not withdrawable until confirmed</span>
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-[16px] p-5 flex flex-col gap-2.5">
          <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
            In-flight request
          </span>
          <span className="font-display text-[28px] leading-[1.15] font-semibold tabular-nums">
            {formatNgn(B.inFlight)}
          </span>
          <span className="text-[13px] text-[#5C5C5C]">
            {B.inFlight > 0 && activeCard
              ? `${activeCard.ref} · ${activeCard.status}`
              : 'No pending request'}
          </span>
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-[16px] p-5 flex flex-col gap-2.5">
          <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
            Total withdrawn
          </span>
          <span className="font-display text-[28px] leading-[1.15] font-semibold tabular-nums">
            {formatNgn(B.withdrawn)}
          </span>
          <span className="text-[13px] text-[#5C5C5C]">Settled to your bank account</span>
        </div>
      </div>

      {/* Main Split */}
      <div className="flex flex-wrap gap-5 items-start">
        <section className="flex-[1.5] basis-[500px] min-w-0 bg-white border border-[#E5E7EB] rounded-[20px] p-6 sm:p-[26px] flex flex-col gap-5">
          {!activeCard ? (
            <>
              <div>
                <h2 className="m-0 text-[20px] font-bold">Request a withdrawal</h2>
                <p className="m-0 mt-1 text-[14px] text-[#5C5C5C]">
                  You can withdraw up to your available balance: confirmed commission minus any
                  reversal offsets. Pending commission isn’t included. Partial amounts are fine.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-baseline gap-3">
                  <label htmlFor="wd-amt" className="text-[14px] font-semibold">
                    Amount to withdraw <span className="text-[#A1281C]">*</span>
                  </label>
                  <span className="text-[13px] text-[#5C5C5C]">
                    Available:{' '}
                    <b className="text-[#1F1F1F] tabular-nums">{formatNgn(B.available)}</b>
                  </span>
                </div>

                <div
                  className={`h-[64px] rounded-[12px] px-4 flex items-center gap-2.5 border ${
                    closed ? 'bg-[#F8F9FA]' : 'bg-white'
                  } ${
                    amtError && !closed
                      ? 'border-[#B42318] shadow-[0_0_0_3px_rgba(180,35,24,0.10)]'
                      : 'border-[#D2D5DA] focus-within:border-[#A15A20]'
                  }`}
                >
                  <span className="font-display text-[26px] font-semibold text-[#5C5C5C]">₦</span>
                  <input
                    id="wd-amt"
                    inputMode="decimal"
                    value={amtStr}
                    disabled={closed}
                    onChange={(e) => setAmtStr(e.target.value)}
                    className="flex-1 min-w-0 border-0 outline-none bg-transparent font-display text-[30px] font-semibold text-[#1F1F1F] tabular-nums"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '₦10,000', val: '10,000.00' },
                    { label: '₦25,000', val: '25,000.00' },
                    {
                      label: `Full balance (${formatNgn(B.available)})`,
                      val: B.available.toFixed(2),
                    },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      disabled={closed}
                      onClick={() => setAmtStr(chip.val)}
                      className="h-9 px-3 rounded-[9px] border border-[#E5E7EB] bg-[#F8F9FA] hover:bg-[#F2F3F5] disabled:opacity-50 text-[13px] font-bold text-[#1F1F1F] cursor-pointer"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                <div
                  className={`flex items-center gap-1.5 text-[13px] ${
                    amtError ? 'text-[#A1281C] font-semibold' : 'text-[#5C5C5C]'
                  }`}
                >
                  {amtError ? <AlertCircle className="w-3.5 h-3.5 shrink-0" /> : null}
                  {amtError ||
                    `Min ${formatNgn(MIN_WITHDRAWAL, 0)} · Max ${formatNgn(
                      MAX_WITHDRAWAL,
                      0
                    )} · Zero transfer fee`}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-baseline">
                  <span className="text-[14px] font-semibold">Pay to</span>
                  <Link
                    href="/agent/settings?tab=payout"
                    className="text-[13px] font-bold text-[#A15A20] hover:text-[#84481A]"
                  >
                    Change payout account
                  </Link>
                </div>
                <div className="flex items-center gap-3.5 border border-[#E5E7EB] rounded-[14px] px-4 py-3.5 bg-[#F8F9FA]">
                  <span className="shrink-0 w-11 h-11 rounded-[12px] bg-white border border-[#E5E7EB] text-[#512728] flex items-center justify-center">
                    <Building2 className="w-[22px] h-[22px]" />
                  </span>
                  <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                    <b className="text-[15px] truncate">
                      {account.bankName} · {account.accountName}
                    </b>
                    <span className="font-mono-code text-[13px] text-[#5C5C5C]">
                      Account {account.accountNumberMasked}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 h-[26px] px-2.5 rounded-[6px] text-[12px] font-bold bg-[#E6F4EC] text-[#1E6B43]">
                    <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                    {account.status}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={cantSubmit}
                onClick={() => setConfirmOpen(true)}
                className="h-[52px] rounded-[12px] border-0 bg-[#A15A20] hover:bg-[#84481A] disabled:bg-[#D2D5DA] disabled:cursor-not-allowed text-white text-[16px] font-bold cursor-pointer transition-colors"
              >
                {closed
                  ? 'Withdrawal window closed'
                  : `Review withdrawal · ${formatNgn(parsedAmt)}`}
              </button>

              <p className="m-0 text-[12px] leading-[1.5] text-[#5C5C5C]">
                FENDOL’s Finance team reviews each request and pays approved requests by bank
                transfer. You’ll get a notification at every step.
              </p>
            </>
          ) : (
            <div className="flex flex-col gap-[18px] animate-fds-up">
              <div className="flex gap-3.5 items-start">
                <span
                  className="shrink-0 w-12 h-12 rounded-full flex items-center justify-center"
                  style={{
                    backgroundColor:
                      activeCard.status === 'Rejected'
                        ? '#FDECEA'
                        : activeCard.status === 'Paid'
                        ? '#E6F4EC'
                        : '#E8F0FB',
                    color:
                      activeCard.status === 'Rejected'
                        ? '#A1281C'
                        : activeCard.status === 'Paid'
                        ? '#1E6B43'
                        : '#1D4E89',
                  }}
                >
                  {activeCard.status === 'Rejected' ? (
                    <X className="w-6 h-6" />
                  ) : (
                    <Check className="w-6 h-6" />
                  )}
                </span>
                <div className="flex flex-col gap-1">
                  <h2 className="m-0 text-[20px] font-bold">
                    {activeCard.status === 'Pending' && 'Request submitted'}
                    {activeCard.status === 'Approved' && 'Request approved by Finance'}
                    {activeCard.status === 'Paid' && 'Payment sent to your bank'}
                    {activeCard.status === 'Rejected' && 'Request rejected · funds returned'}
                  </h2>
                  <p className="m-0 text-[14px] leading-[1.55] text-[#3A3A3A]">{activeCard.note}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F8F9FA] rounded-[14px] p-4">
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] text-[#5C5C5C]">Withdrawal reference</span>
                  <b className="font-mono-code text-[14px]">{activeCard.ref}</b>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] text-[#5C5C5C]">Amount</span>
                  <b className="text-[15px] tabular-nums">{formatNgn(activeCard.amt)}</b>
                </div>
                <div className="flex flex-col gap-1 items-start">
                  <span className="text-[12px] text-[#5C5C5C]">Request status</span>
                  <StatusBadge status={activeCard.status} />
                </div>
              </div>

              <div className="border border-dashed border-[#D2D5DA] rounded-[14px] p-3.5 flex flex-wrap items-center gap-2">
                <span className="flex-1 basis-[200px] text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
                  Finance workflow status (API)
                </span>
                {(['Pending', 'Approved', 'Paid', 'Rejected'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => void handleLifecycleChange(st)}
                    className={`h-8 px-2.5 rounded-[8px] border-0 text-[12px] font-bold cursor-pointer ${
                      activeCard.status === st
                        ? 'bg-[#512728] text-white'
                        : 'bg-[#F2F3F5] text-[#3A3A3A]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setActiveCard(null)}
                  className="h-8 px-2.5 rounded-[8px] border border-[#D2D5DA] bg-white text-[12px] font-bold text-[#1F1F1F] cursor-pointer"
                >
                  New request
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right Aside */}
        <aside className="flex-1 basis-[320px] min-w-0 flex flex-col gap-5">
          <section className="bg-white border border-[#E5E7EB] rounded-[20px] p-[22px] flex flex-col gap-3.5">
            <h2 className="m-0 text-[18px] font-bold">Withdrawal schedule</h2>
            <dl className="m-0 grid grid-cols-[minmax(96px,130px)_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-[14px]">
              <dt className="text-[#5C5C5C]">Request days</dt>
              <dd className="m-0 font-semibold">Mon – Wed, 09:00 – 17:00 WAT</dd>
              <dt className="text-[#5C5C5C]">Payment day</dt>
              <dd className="m-0 font-semibold">By Friday of the same week</dd>
              <dt className="text-[#5C5C5C]">Minimum</dt>
              <dd className="m-0 font-semibold tabular-nums">₦5,000.00</dd>
              <dt className="text-[#5C5C5C]">Transfer fee</dt>
              <dd className="m-0 font-semibold">₦0.00 (covered by FENDOL)</dd>
            </dl>
            <div className="flex gap-1" aria-label="This week">
              {weekDays.map((d) => (
                <div
                  key={d.n}
                  className={`flex-1 flex flex-col items-center gap-1 py-2 rounded-[8px] border ${
                    d.today
                      ? 'bg-[#512728] text-white border-[#512728]'
                      : d.open
                      ? 'bg-[#E6F4EC] text-[#1E6B43] border-[#BFE0CC]'
                      : d.pay
                      ? 'bg-[#FCF6F1] text-[#84481A] border-[#EDCFB6]'
                      : 'bg-[#F8F9FA] text-[#5C5C5C] border-[#F0F1F3]'
                  }`}
                >
                  <span className="text-[11px] font-bold">{d.n}</span>
                  <span className="text-[14px] font-extrabold">{d.d}</span>
                </div>
              ))}
            </div>
            <span className="text-[12px] text-[#5C5C5C]">
              This week: requests Mon 16 – Wed 18 Nov, payment by Fri 20 Nov.
            </span>
          </section>

          <section className="bg-white border border-[#E5E7EB] rounded-[20px] p-[22px] flex flex-col gap-2.5">
            <div className="flex justify-between items-baseline">
              <h2 className="m-0 text-[16px] font-bold">How your balance adds up</h2>
              <Link href="/agent/earnings#trace" className="text-[13px] font-bold text-[#A15A20]">
                Full trace
              </Link>
            </div>
            {[
              { k: 'Confirmed unpaid', v: formatNgn(B.confirmedUnpaid) },
              { k: 'Reversal offsets', v: formatNgn(-B.reversal) },
              { k: 'Held in active request', v: formatNgn(-B.inFlight) },
              { k: 'Available to withdraw', v: formatNgn(B.available), bold: true },
            ].map((row) => (
              <div
                key={row.k}
                className={`flex justify-between gap-3 text-[13px] py-1.5 border-b border-[#F0F1F3] last:border-b-0 ${
                  row.bold ? 'font-extrabold text-[#512728]' : 'text-[#3A3A3A]'
                }`}
              >
                <span>{row.k}</span>
                <span className="tabular-nums">{row.v}</span>
              </div>
            ))}
          </section>
        </aside>
      </div>

      {/* Withdrawal History Table */}
      <section className="bg-white border border-[#E5E7EB] rounded-[16px] overflow-hidden">
        <div className="px-5 py-4 flex justify-between items-center border-b border-[#E5E7EB]">
          <h2 className="m-0 text-[18px] font-bold">Withdrawal history</h2>
          <Link href="/agent/payments" className="text-[14px] font-bold text-[#A15A20]">
            Payment history
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-[14px]">
            <thead>
              <tr className="bg-[#F8F9FA] text-left">
                <th scope="col" className="px-5 py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Withdrawal reference
                </th>
                <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C] text-right">
                  Amount
                </th>
                <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Request date
                </th>
                <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Processing date
                </th>
                <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Request status
                </th>
                <th scope="col" className="px-5 py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Details
                </th>
              </tr>
            </thead>
            <tbody>
              {history.map((w) => (
                <tr key={w.ref} className="border-t border-[#F0F1F3] h-[58px]">
                  <td className="px-5 font-mono-code text-[13px] font-semibold">{w.ref}</td>
                  <td className="px-3 text-right font-bold tabular-nums">{formatNgn(w.amt)}</td>
                  <td className="px-3 text-[#3A3A3A] whitespace-nowrap">{w.req}</td>
                  <td className="px-3 text-[#3A3A3A] whitespace-nowrap">{w.proc}</td>
                  <td className="px-3">
                    <StatusBadge status={w.status} />
                  </td>
                  <td className="px-5 py-2 text-[13px] text-[#5C5C5C] max-w-[340px]">{w.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Confirmation Modal */}
      {confirmOpen ? (
        <div
          className="fixed inset-0 z-40 bg-[#1F1414]/48 flex items-center justify-center p-4"
          onClick={() => setConfirmOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="wd-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] bg-white rounded-[24px] p-6 flex flex-col gap-[18px] shadow-[0_24px_48px_-12px_rgba(16,24,40,0.3)] animate-fds-up"
          >
            <div className="flex flex-col gap-1.5">
              <h3 id="wd-title" className="m-0 text-[20px] font-bold">
                Confirm your withdrawal
              </h3>
              <p className="m-0 text-[14px] text-[#5C5C5C]">
                Please check the details. You can’t edit a request after it’s submitted.
              </p>
            </div>

            <div className="text-center p-[18px] bg-[#FCF6F1] rounded-[16px]">
              <span className="font-display text-[38px] font-semibold text-[#512728] tabular-nums">
                {formatNgn(parsedAmt)}
              </span>
            </div>

            <dl className="m-0 grid grid-cols-[minmax(110px,165px)_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-[14px] border border-[#E5E7EB] rounded-[14px] px-4 py-3.5">
              <dt className="text-[#5C5C5C]">Withdrawal amount</dt>
              <dd className="m-0 font-bold tabular-nums">{formatNgn(parsedAmt)}</dd>
              <dt className="text-[#5C5C5C]">Bank name</dt>
              <dd className="m-0 font-semibold">
                {account.bankName} · {account.accountName}
              </dd>
              <dt className="text-[#5C5C5C]">Account number</dt>
              <dd className="m-0 font-mono-code font-semibold">{account.accountNumberMasked}</dd>
              <dt className="text-[#5C5C5C]">Charges</dt>
              <dd className="m-0 font-semibold tabular-nums">₦0.00</dd>
              <dt className="text-[#5C5C5C]">Expected payment</dt>
              <dd className="m-0 font-semibold">By Fri 20 Nov 2026</dd>
              <dt className="text-[#1F1F1F] font-bold pt-2 border-t border-[#F0F1F3]">
                Net payable
              </dt>
              <dd className="m-0 font-extrabold text-[16px] pt-2 border-t border-[#F0F1F3] tabular-nums">
                {formatNgn(parsedAmt)}
              </dd>
            </dl>

            <span className="text-[13px] text-[#5C5C5C]">
              Available after this request:{' '}
              <b className="text-[#1F1F1F] tabular-nums">{formatNgn(B.available - parsedAmt)}</b>
            </span>

            <button
              type="button"
              role="checkbox"
              aria-checked={ack}
              onClick={() => setAck((v) => !v)}
              className="flex gap-3 items-start border-0 bg-transparent p-0 text-left cursor-pointer text-[14px] leading-[1.5] text-[#1F1F1F]"
            >
              <span
                className="shrink-0 w-5 h-5 mt-0.5 rounded-[6px] inline-flex items-center justify-center border-2"
                style={{
                  backgroundColor: ack ? '#A15A20' : '#FFFFFF',
                  borderColor: ack ? '#A15A20' : '#A3A3A3',
                }}
              >
                {ack ? <Check className="w-3.5 h-3.5 text-white stroke-[3.5]" /> : null}
              </span>
              I confirm the amount and bank details are correct. I understand that a submitted
              request can’t be edited.
            </button>

            <div className="flex justify-end gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="h-[46px] px-[18px] rounded-[10px] border border-[#D2D5DA] bg-white text-[15px] font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!ack || submitting}
                onClick={() => void handleConfirmSubmit()}
                className="h-[46px] px-5 rounded-[10px] border-0 bg-[#A15A20] hover:bg-[#84481A] disabled:bg-[#D2D5DA] text-white text-[15px] font-bold cursor-pointer inline-flex items-center gap-2"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Confirm and submit
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

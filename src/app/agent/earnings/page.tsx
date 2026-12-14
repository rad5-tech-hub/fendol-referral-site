'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Check, ChevronDown, ChevronRight, Download, Search, Undo2 } from 'lucide-react'
import { getAgentEarnings, type EarningsResponse } from '@/api/portal'
import { useAgentSession } from '@/context/AgentSessionContext'
import {
  COMMISSION_LADDER,
  computeBalances,
  MONTHLY_EARNINGS,
  SAMPLE_REVERSALS,
  type CommissionStatus,
} from '@/lib/fendol-data'
import { formatNgn, purchaseLabel } from '@/lib/validation'
import { StatusBadge } from '@/components/StatusBadge'

export default function AgentEarningsPage() {
  const { flash } = useAgentSession()
  const [exportOpen, setExportOpen] = useState(false)
  const [openTrace, setOpenTrace] = useState<string | null>('avail')
  const [hoverMonth, setHoverMonth] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [dateF, setDateF] = useState<'all' | 'nov' | 'oct'>('all')
  const [statusF, setStatusF] = useState<'all' | CommissionStatus>('all')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<EarningsResponse | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getAgentEarnings({ q, date: dateF, status: statusF, page }, controller.signal)
      .then((res) => setData(res))
      .catch(() => {})
    return () => controller.abort()
  }, [q, dateF, statusF, page])

  const fb = computeBalances()
  const B = data?.balances ?? {
    earned: fb.earned,
    available: fb.available,
    pending: fb.pending,
    pendingCount: fb.pendingCount,
    confirmedGross: fb.confirmedGross,
    confirmedUnpaid: fb.confirmedUnpaid,
    reversal: fb.reversal,
    inFlight: fb.inFlight,
    withdrawn: fb.withdrawn,
    balanced: true,
  }
  const trace = data?.trace ?? {
    pendingRecs: fb.trace.pendingRecs,
    confRecs: fb.trace.confRecs,
    earlierConfirmed: fb.trace.earlier.confirmed,
    reversals: SAMPLE_REVERSALS,
    paidWdrs: fb.trace.paidWdrs,
    paidCommissionCount: fb.trace.paidRecs.length + fb.trace.earlier.paid.count,
  }
  const monthly = data?.monthly ?? [...MONTHLY_EARNINGS]
  const ladder = data?.ladder ?? [...COMMISSION_LADDER]
  const visibleRows = data?.ledger.items ?? []
  const totalRecords = data?.ledger.total ?? 0
  const pageCount = data?.ledger.pageCount ?? 1
  const curPage = data?.ledger.page ?? page

  const triggerDownload = (month: 'all' | 'nov', label: string) => {
    setExportOpen(false)
    if (typeof window !== 'undefined') {
      window.location.href = `/api/agent/earnings/statement?month=${month}`
    }
    flash('Statement downloading', `${label} is downloading as CSV.`)
  }

  const cards = [
    {
      label: 'Total earnings',
      value: formatNgn(B.earned),
      ctx: 'Pending + available + withdrawn',
      sw: '#2A1414',
      swb: '#2A1414',
    },
    {
      label: 'Available to withdraw',
      value: formatNgn(B.available),
      ctx:
        B.inFlight > 0
          ? `${formatNgn(B.inFlight)} held in active request`
          : 'Confirmed minus reversal offsets',
      sw: '#C0692A',
      swb: '#C0692A',
    },
    {
      label: 'Pending commission',
      value: formatNgn(B.pending),
      ctx: `${B.pendingCount} orders awaiting verification`,
      sw: '#EDCFB6',
      swb: '#E0AE86',
    },
    {
      label: 'Withdrawn (paid)',
      value: formatNgn(B.withdrawn),
      ctx: `${trace.paidWdrs.length} bank transfers settled`,
      sw: '#512728',
      swb: '#512728',
    },
  ]

  const traceRows = [
    {
      id: 'avail',
      label: 'Available to withdraw',
      formula: `Confirmed unpaid (${formatNgn(B.confirmedUnpaid)}) − Reversals (${formatNgn(B.reversal)})${B.inFlight > 0 ? ` − In-flight (${formatNgn(B.inFlight)})` : ''}`,
      value: formatNgn(B.available),
      color: '#1E6B43',
      items: [
        ...trace.confRecs.map((r) => ({
          ref: r.ref,
          note: `${r.ch} · ${purchaseLabel(r.p)} (${r.rate}%) · confirmed ${r.confirmed}`,
          amt: formatNgn(r.comm),
        })),
        {
          ref: 'EARLIER-CONF',
          note: `${trace.earlierConfirmed.count} earlier confirmed commissions (before 20 Oct 2026)`,
          amt: formatNgn(trace.earlierConfirmed.amount),
        },
        ...trace.reversals.map((rev) => ({
          ref: rev.ref,
          note: rev.reason,
          amt: formatNgn(-rev.amount),
        })),
      ],
    },
    {
      id: 'pend',
      label: 'Pending commission',
      formula: `${B.pendingCount} referrals awaiting delivery, payment or attribution review`,
      value: formatNgn(B.pending),
      color: '#7A4B00',
      items: trace.pendingRecs.map((r) => ({
        ref: r.ref,
        note: `${r.ch} · ${r.status} · ${r.why}`,
        amt: formatNgn(r.comm),
      })),
    },
    {
      id: 'wdr',
      label: 'Withdrawn (paid out)',
      formula: `${trace.paidWdrs.length} completed bank transfers settled against ${trace.paidCommissionCount} commissions`,
      value: formatNgn(B.withdrawn),
      color: '#512728',
      items: trace.paidWdrs.map((w) => ({
        ref: w.ref,
        note: `Paid ${w.proc} · ${w.note}`,
        amt: formatNgn(w.amt),
      })),
    },
  ]

  const maxBar = 46000

  return (
    <>
      <div className="flex flex-wrap justify-between items-end gap-4 relative">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[28px] leading-9 font-bold tracking-[-0.01em]">
            Earnings &amp; commissions
          </h1>
          <p className="m-0 text-[15px] text-[#5C5C5C]">
            What you’ve earned, what’s confirmed, and what’s available to withdraw.
          </p>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setExportOpen((v) => !v)}
            aria-expanded={exportOpen}
            className="h-11 px-4 rounded-[10px] border border-[#D2D5DA] bg-white hover:bg-[#F8F9FA] text-[14px] font-bold cursor-pointer inline-flex items-center gap-2"
          >
            <Download className="w-[18px] h-[18px]" aria-hidden="true" />
            Download statement
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {exportOpen ? (
            <div
              role="menu"
              className="absolute right-0 top-full mt-2 z-20 w-[280px] bg-white border border-[#E5E7EB] rounded-[14px] shadow-[0_6px_16px_-4px_rgba(16,24,40,0.14)] p-1.5 animate-fds-up"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => triggerDownload('all', 'Full commission ledger (CSV)')}
                className="w-full text-left border-0 bg-transparent hover:bg-[#F8F9FA] px-3 py-2.5 rounded-[8px] cursor-pointer flex flex-col gap-0.5"
              >
                <b className="text-[14px] text-[#1F1F1F]">Full commission ledger (CSV)</b>
                <span className="text-[12px] text-[#5C5C5C]">
                  Spreadsheet-ready rows with rates &amp; statuses
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => triggerDownload('nov', 'November 2026 statement (CSV)')}
                className="w-full text-left border-0 bg-transparent hover:bg-[#F8F9FA] px-3 py-2.5 rounded-[8px] cursor-pointer flex flex-col gap-0.5"
              >
                <b className="text-[14px] text-[#1F1F1F]">This month only (CSV)</b>
                <span className="text-[12px] text-[#5C5C5C]">
                  November 2026 earnings &amp; pending orders
                </span>
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((k) => (
          <div
            key={k.label}
            className="bg-white border border-[#E5E7EB] rounded-[16px] p-5 flex flex-col gap-2.5 shadow-[0_1px_2px_rgba(16,24,40,0.05)]"
          >
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-[3px] border"
                style={{ backgroundColor: k.sw, borderColor: k.swb }}
              />
              <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
                {k.label}
              </span>
            </div>
            <span className="font-display text-[30px] leading-[34px] font-semibold tabular-nums">
              {k.value}
            </span>
            <span className="text-[13px] leading-[1.45] text-[#5C5C5C]">{k.ctx}</span>
          </div>
        ))}
      </div>

      {/* Available Balance Equation */}
      <section
        aria-label="How your available balance is calculated"
        className="bg-white border border-[#E5E7EB] rounded-[16px] px-[22px] py-[18px] flex flex-wrap items-center gap-x-[22px] gap-y-3.5"
      >
        <span className="text-[14px] font-bold">Available to withdraw</span>
        <div className="flex-1 basis-[420px] flex flex-wrap items-center gap-2.5 text-[14px] tabular-nums">
          <span className="bg-[#E8F0FB] text-[#1D4E89] font-bold px-2.5 py-1.5 rounded-[8px]">
            Confirmed {formatNgn(B.confirmedUnpaid)}
          </span>
          <span aria-hidden="true" className="font-bold text-[#5C5C5C]">
            −
          </span>
          <span className="bg-[#F1EBFA] text-[#5B3A9A] font-bold px-2.5 py-1.5 rounded-[8px]">
            Reversal offset {formatNgn(B.reversal)}
          </span>
          {B.inFlight > 0 ? (
            <>
              <span aria-hidden="true" className="font-bold text-[#5C5C5C]">
                −
              </span>
              <span className="bg-[#FFF6E0] text-[#7A4B00] font-bold px-2.5 py-1.5 rounded-[8px]">
                In-flight {formatNgn(B.inFlight)}
              </span>
            </>
          ) : null}
          <span aria-hidden="true" className="font-bold text-[#5C5C5C]">
            =
          </span>
          <span className="bg-[#512728] text-white font-extrabold px-3 py-1.5 rounded-[8px]">
            {formatNgn(B.available)}
          </span>
        </div>
        <Link
          href="/agent/withdrawals"
          className="h-10 px-4 rounded-[10px] bg-[#A15A20] hover:bg-[#84481A] text-white inline-flex items-center text-[14px] font-bold transition-colors"
        >
          Withdraw
        </Link>
      </section>

      {/* Balance Trace Accordion */}
      <section
        id="trace"
        className="bg-white border border-[#E5E7EB] rounded-[16px] overflow-hidden"
      >
        <div className="px-[22px] py-[18px] border-b border-[#F0F1F3] flex flex-wrap justify-between gap-2.5 items-baseline">
          <div>
            <h2 className="m-0 text-[18px] font-bold">Where every balance comes from</h2>
            <p className="m-0 mt-0.5 text-[13px] text-[#5C5C5C]">
              Open a line to see the records behind it. The dashboard, withdrawals and payment
              history all use these same records.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#1E6B43] bg-[#E6F4EC] px-2.5 py-1 rounded-[6px]">
            <Check className="w-3 h-3 stroke-[3]" />
            {B.balanced ? 'Ledger balanced' : 'Reconciling'}
          </span>
        </div>

        {traceRows.map((row) => {
          const isOpen = openTrace === row.id
          return (
            <div key={row.id} className="border-b border-[#F0F1F3] last:border-b-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenTrace(isOpen ? null : row.id)}
                className={`w-full border-0 px-[22px] py-3.5 grid grid-cols-[minmax(0,1fr)_auto_24px] gap-4 items-center text-left cursor-pointer transition-colors ${
                  isOpen ? 'bg-[#FCF6F1]' : 'bg-white hover:bg-[#F8F9FA]'
                }`}
              >
                <span className="flex flex-col gap-0.5">
                  <b className="text-[14px] text-[#1F1F1F]">{row.label}</b>
                  <span className="text-[12px] text-[#5C5C5C]">{row.formula}</span>
                </span>
                <b className="text-[15px] tabular-nums" style={{ color: row.color }}>
                  {row.value}
                </b>
                {isOpen ? (
                  <ChevronDown className="w-4 h-4 text-[#5C5C5C]" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-[#5C5C5C]" />
                )}
              </button>
              {isOpen ? (
                <div className="px-[22px] pb-4 pt-1 flex flex-col">
                  {row.items.map((item) => (
                    <div
                      key={item.ref}
                      className="flex flex-wrap sm:flex-nowrap justify-between gap-2 sm:gap-3 py-2 border-b border-dashed border-[#F0F1F3] last:border-b-0 text-[13px]"
                    >
                      <span className="font-mono-code font-semibold shrink-0">{item.ref}</span>
                      <span className="flex-1 text-[#5C5C5C] min-w-0">{item.note}</span>
                      <b className="tabular-nums shrink-0">{item.amt}</b>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          )
        })}
      </section>

      {/* Refund / Reversal Policy */}
      <section className="bg-white border border-[#E5E7EB] rounded-[16px] p-[22px] flex flex-col gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-[10px] bg-[#F1EBFA] text-[#5B3A9A] flex items-center justify-center">
            <Undo2 className="w-[18px] h-[18px]" aria-hidden="true" />
          </span>
          <h2 className="m-0 text-[18px] font-bold">If a customer is refunded</h2>
        </div>
        <ul className="m-0 pl-5 flex flex-col gap-2 text-[14px] leading-[1.55] text-[#3A3A3A]">
          <li>
            <b>Before confirmation:</b> the referral is cancelled and no commission is due.
          </li>
          <li>
            <b>After confirmation, not yet paid:</b> a reversal entry removes it from your available
            balance.
          </li>
          <li>
            <b>After you’ve been paid:</b> a reversal entry is taken from your future available
            earnings, as with ORD-2610-04387 on Tue 10 Nov 2026.
          </li>
          <li>
            Your original commission record is never deleted or changed. The reversal appears as its
            own line.
          </li>
        </ul>
      </section>

      {/* Monthly Stacked Bar Chart + Commission Rates Ladder */}
      <div className="flex flex-wrap gap-5 items-stretch">
        <section className="flex-[2] basis-[520px] min-w-0 bg-white border border-[#E5E7EB] rounded-[16px] p-[22px] flex flex-col gap-4">
          <div className="flex flex-wrap justify-between items-start gap-3">
            <div>
              <h2 className="m-0 text-[18px] font-bold">Earnings breakdown</h2>
              <p className="m-0 mt-0.5 text-[13px] text-[#5C5C5C]">
                Commission earned per month by its current status · Jun – Nov 2026
              </p>
            </div>
            <div className="flex gap-3.5 text-[13px] font-semibold text-[#3A3A3A]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[3px] bg-[#512728]" /> Paid
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[3px] bg-[#C0692A]" /> Confirmed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[3px] bg-[#EDCFB6] border border-[#E0AE86]" />{' '}
                Pending
              </span>
            </div>
          </div>

          <div
            className="relative flex items-end gap-3 sm:gap-[18px] h-[240px] px-2 border-b border-[#D2D5DA]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, transparent 0 49px, #F0F1F3 49px 50px)',
            }}
          >
            {monthly.map((m, idx) => {
              const net = m.paid + m.conf + m.pend - m.rev
              const hPd = Math.round((m.paid / maxBar) * 195)
              const hC = Math.round((m.conf / maxBar) * 195)
              const hP = Math.round((m.pend / maxBar) * 195)
              const isHovered = hoverMonth === m.month
              return (
                <div
                  key={m.month}
                  onMouseEnter={() => setHoverMonth(m.month)}
                  onMouseLeave={() => setHoverMonth(null)}
                  className="flex-1 h-full flex flex-col justify-end items-center gap-1.5 relative cursor-pointer"
                >
                  <span className="text-[11px] sm:text-[12px] font-bold text-[#1F1F1F] tabular-nums">
                    ₦{Math.round(net / 1000)}k
                  </span>
                  <div className="w-full max-w-[56px] flex flex-col gap-0.5">
                    {hP > 0 ? (
                      <div style={{ height: `${hP}px` }} className="bg-[#EDCFB6] rounded-t-[4px]" />
                    ) : null}
                    {hC > 0 ? (
                      <div
                        style={{ height: `${hC}px` }}
                        className={`bg-[#C0692A] ${hP === 0 ? 'rounded-t-[4px]' : ''}`}
                      />
                    ) : null}
                    {hPd > 0 ? (
                      <div
                        style={{ height: `${hPd}px` }}
                        className={`bg-[#512728] ${hP === 0 && hC === 0 ? 'rounded-t-[4px]' : ''}`}
                      />
                    ) : null}
                  </div>
                  {isHovered ? (
                    <div
                      className={`absolute top-0 z-10 pointer-events-none bg-[#1F1F1F] text-white rounded-[10px] px-3 py-2.5 text-[12px] flex flex-col gap-1 min-w-[180px] shadow-[0_6px_16px_-4px_rgba(16,24,40,0.3)] ${
                        idx >= 4 ? 'right-0' : 'left-0'
                      }`}
                    >
                      <b>{m.month} 2026</b>
                      <span className="flex justify-between gap-3">
                        <span>Paid</span>
                        <b className="tabular-nums">{formatNgn(m.paid)}</b>
                      </span>
                      <span className="flex justify-between gap-3">
                        <span>Confirmed</span>
                        <b className="tabular-nums">{formatNgn(m.conf)}</b>
                      </span>
                      <span className="flex justify-between gap-3">
                        <span>Pending</span>
                        <b className="tabular-nums">{formatNgn(m.pend)}</b>
                      </span>
                      {m.rev > 0 ? (
                        <span className="flex justify-between gap-3 text-[#D9C8F5]">
                          <span>Reversal</span>
                          <b className="tabular-nums">−{formatNgn(m.rev)}</b>
                        </span>
                      ) : null}
                      <span className="flex justify-between gap-3 border-t border-[#3A3A3A] pt-1">
                        <span>Net earned</span>
                        <b className="tabular-nums">{formatNgn(net)}</b>
                      </span>
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>

          <div className="flex gap-3 sm:gap-[18px] px-2">
            {monthly.map((m) => (
              <span key={m.month} className="flex-1 text-center text-[12px] text-[#5C5C5C]">
                {m.month}
              </span>
            ))}
          </div>

          <p className="m-0 text-[12px] text-[#5C5C5C]">
            November includes a −₦1,420.00 reversal (ORD-2610-04387 was refunded after payout). Bar
            labels show net earnings per month.
          </p>
        </section>

        <section className="flex-1 basis-[320px] min-w-0 bg-white border border-[#E5E7EB] rounded-[16px] p-[22px] flex flex-col gap-3.5">
          <div className="flex justify-between items-start gap-2.5">
            <div>
              <h2 className="m-0 text-[18px] font-bold">Your commission rates</h2>
              <p className="m-0 mt-0.5 text-[13px] text-[#5C5C5C]">
                “Standard 2026” · in effect since 1 Jun 2026
              </p>
            </div>
            <span className="inline-flex items-center h-6 px-2 rounded-[6px] text-[12px] font-bold bg-[#E6F4EC] text-[#1E6B43]">
              Active
            </span>
          </div>
          <p className="m-0 text-[13px] leading-[1.55] text-[#3A3A3A]">
            Each referred customer’s purchases earn a rate based on whether it’s their 1st, 2nd,
            3rd… purchase.
          </p>
          <div className="flex flex-col border border-[#F0F1F3] rounded-[12px] overflow-hidden">
            {ladder.map((l) => (
              <div
                key={l.p}
                className="flex items-center gap-3 px-3.5 py-2.5 border-b border-[#F0F1F3] last:border-b-0 text-[14px]"
              >
                <span className="flex-1 font-semibold">{l.p}</span>
                <span className="w-[90px] h-1.5 rounded-[3px] bg-[#F2F3F5] overflow-hidden">
                  <span className="block h-full bg-[#C0692A]" style={{ width: l.w }} />
                </span>
                <b className="w-[34px] text-right">{l.r}</b>
              </div>
            ))}
          </div>
          <p className="m-0 text-[12px] leading-[1.5] text-[#5C5C5C]">
            FENDOL sets these rates. A new structure applies only to purchases made after its
            effective date. Every commission keeps the rate in force on its purchase date.
          </p>
        </section>
      </div>

      {/* Commission History Ledger */}
      <section className="bg-white border border-[#E5E7EB] rounded-[16px] overflow-hidden">
        <div className="px-[18px] py-4 flex flex-wrap justify-between items-center gap-3 border-b border-[#F0F1F3]">
          <h2 className="m-0 text-[18px] font-bold">Commission history</h2>
          <div className="flex flex-wrap gap-2 items-center">
            <label className="h-10 border border-[#D2D5DA] rounded-[10px] flex items-center gap-2 px-3 bg-white">
              <Search className="w-4 h-4 text-[#5C5C5C]" />
              <span className="sr-only">Search transactions</span>
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value)
                  setPage(1)
                }}
                placeholder="Search reference"
                className="w-[160px] border-0 outline-none text-[14px] bg-transparent"
              />
            </label>
            <label className="inline-flex items-center gap-1.5 h-10 border border-[#D2D5DA] rounded-[10px] pl-3 pr-1 text-[13px] font-semibold text-[#5C5C5C]">
              Date
              <select
                value={dateF}
                onChange={(e) => {
                  setDateF(e.target.value as 'all' | 'nov' | 'oct')
                  setPage(1)
                }}
                className="h-9 border-0 bg-transparent text-[14px] font-bold text-[#1F1F1F] outline-none"
              >
                <option value="all">All time</option>
                <option value="nov">November 2026</option>
                <option value="oct">October 2026</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-1.5 h-10 border border-[#D2D5DA] rounded-[10px] pl-3 pr-1 text-[13px] font-semibold text-[#5C5C5C]">
              Status
              <select
                value={statusF}
                onChange={(e) => {
                  setStatusF(e.target.value as 'all' | CommissionStatus)
                  setPage(1)
                }}
                className="h-9 border-0 bg-transparent text-[14px] font-bold text-[#1F1F1F] outline-none"
              >
                <option value="all">All</option>
                <option value="Pending">Pending</option>
                <option value="Under review">Under review</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Paid">Paid</option>
                <option value="Reversed">Reversed</option>
                <option value="Cancelled">Cancelled</option>
                <option value="Invalid">Invalid</option>
              </select>
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-[14px]">
            <thead>
              <tr className="bg-[#F8F9FA] text-left">
                <th scope="col" className="px-[18px] py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Transaction reference
                </th>
                <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Date
                </th>
                <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Channel
                </th>
                <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C] text-right">
                  Commissionable amount
                </th>
                <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Purchase
                </th>
                <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C] text-right">
                  Rate
                </th>
                <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C] text-right">
                  Commission
                </th>
                <th scope="col" className="px-[18px] py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Commission status
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((r) => (
                <tr
                  key={r.ref}
                  className="border-t border-[#F0F1F3] h-14"
                  style={{ backgroundColor: r.isReversal ? '#FAF7FE' : '#FFFFFF' }}
                >
                  <td className="px-[18px] py-1.5">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-mono-code text-[13px] font-semibold">{r.ref}</span>
                      <span className="text-[12px] text-[#5C5C5C]">{r.sub}</span>
                    </div>
                  </td>
                  <td className="px-3 whitespace-nowrap text-[#3A3A3A]">{r.date}</td>
                  <td className="px-3">{r.ch}</td>
                  <td className="px-3 text-right tabular-nums text-[#3A3A3A]">{r.baseF}</td>
                  <td className="px-3 whitespace-nowrap text-[#3A3A3A]">{r.pS}</td>
                  <td className="px-3 text-right">{r.rateF}</td>
                  <td
                    className={`px-3 text-right font-bold tabular-nums whitespace-nowrap ${
                      r.isReversal
                        ? 'text-[#5B3A9A]'
                        : r.status === 'Cancelled' || r.status === 'Invalid'
                        ? 'text-[#5C5C5C] line-through'
                        : 'text-[#1F1F1F]'
                    }`}
                  >
                    {r.amt}
                  </td>
                  <td className="px-[18px]">
                    <StatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {visibleRows.length === 0 ? (
          <div className="px-[18px] py-10 text-center text-[14px] text-[#5C5C5C]">
            No commission records match these filters.{' '}
            <button
              type="button"
              onClick={() => {
                setQ('')
                setDateF('all')
                setStatusF('all')
              }}
              className="border-0 bg-transparent text-[14px] font-bold text-[#A15A20] cursor-pointer"
            >
              Clear filters
            </button>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 px-[18px] py-3.5 border-t border-[#E5E7EB]">
          <span className="text-[13px] text-[#5C5C5C]">
            Showing{' '}
            <b className="text-[#1F1F1F]">
              {totalRecords ? (curPage - 1) * 10 + 1 : 0}–{Math.min(curPage * 10, totalRecords)}
            </b>{' '}
            of <b className="text-[#1F1F1F]">{totalRecords}</b> records
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={curPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-9 px-3 rounded-[8px] border border-[#E5E7EB] bg-white disabled:opacity-45 text-[13px] font-bold cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={curPage >= pageCount}
              onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
              className="h-9 px-3 rounded-[8px] border border-[#E5E7EB] bg-white disabled:opacity-45 text-[13px] font-bold cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </>
  )
}

'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Globe,
  HelpCircle,
  Info,
  Lock,
  Search,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react'
import { getAgentReferrals, type ReferralsResponse } from '@/api/portal'
import {
  STATUS_GUIDE,
  type CommissionStatus,
  type ReferralRecord,
} from '@/lib/fendol-data'
import { formatNgn, purchaseLabel } from '@/lib/validation'
import { getStatusSoftBg, StatusBadge } from '@/components/StatusBadge'

export default function AgentActivityPage() {
  const [tab, setTab] = useState<'all' | 'online' | 'walkin'>('all')
  const [q, setQ] = useState('')
  const [dateF, setDateF] = useState<'all' | '7' | '30' | '90'>('all')
  const [statusF, setStatusF] = useState<'all' | CommissionStatus>('all')
  const [page, setPage] = useState(1)
  const [guideOpen, setGuideOpen] = useState(false)
  const [selected, setSelected] = useState<ReferralRecord | null>(null)

  const [data, setData] = useState<ReferralsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    getAgentReferrals(
      { tab, q, date: dateF, status: statusF, page, pageSize: 10 },
      controller.signal
    )
      .then((res) => {
        setData(res)
        setLoading(false)
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError('We couldn’t load your referrals. Check your connection and try again.')
        setLoading(false)
      })
    return () => controller.abort()
  }, [tab, q, dateF, statusF, page, reloadTick])

  const hasFilters = statusF !== 'all' || dateF !== 'all' || q.trim().length > 0
  const rows = data?.items ?? []
  const total = data?.total ?? 0
  const pageCount = data?.pageCount ?? 1
  const currentPage = data?.page ?? page
  const counts = data?.counts ?? { all: 128, online: 84, walkin: 44 }

  const clearFilters = () => {
    setQ('')
    setDateF('all')
    setStatusF('all')
    setPage(1)
  }

  const buildTimeline = (r: ReferralRecord) => {
    const steps: { t: string; when: string; dotBg: string; color: string }[] = [
      { t: 'Purchase recorded', when: r.recorded, dotBg: '#1E6B43', color: '#1F1F1F' },
    ]
    if (r.status === 'Pending') {
      steps.push({
        t: r.ch === 'Online' ? 'Awaiting delivery & verification' : 'Awaiting payment verification',
        when: 'In progress',
        dotBg: '#D96822',
        color: '#7A4B00',
      })
    } else if (r.status === 'Under review') {
      steps.push({
        t: 'Attribution under review',
        when: 'FENDOL team reviewing',
        dotBg: '#A15A20',
        color: '#84481A',
      })
    } else if (r.status === 'Cancelled') {
      steps.push({
        t: 'Order cancelled before delivery',
        when: r.cancelled || r.date,
        dotBg: '#6B7280',
        color: '#3F4752',
      })
    } else if (r.status === 'Invalid') {
      steps.push({
        t: 'Marked invalid (self-referral)',
        when: r.invalid || r.date,
        dotBg: '#A1281C',
        color: '#A1281C',
      })
    } else {
      steps.push({
        t: 'Commission confirmed',
        when: r.confirmed || r.date,
        dotBg: '#1D4E89',
        color: '#1F1F1F',
      })
      if (r.paid) {
        steps.push({
          t: `Paid in ${r.wdr || 'payout'}`,
          when: r.paid,
          dotBg: '#1E6B43',
          color: '#1E6B43',
        })
      }
      if (r.reversed) {
        steps.push({
          t: 'Order refunded · Reversal entry added',
          when: r.reversed,
          dotBg: '#5B3A9A',
          color: '#5B3A9A',
        })
      }
    }
    return steps
  }

  return (
    <>
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[28px] leading-9 font-bold tracking-[-0.01em]">
            Referral activity
          </h1>
          <p className="m-0 text-[15px] text-[#5C5C5C]">
            Every purchase linked to your link or code, online and walk-in.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setGuideOpen((v) => !v)}
          aria-expanded={guideOpen}
          className="h-11 px-4 rounded-[10px] border border-[#D2D5DA] bg-white hover:bg-[#F8F9FA] text-[14px] font-bold cursor-pointer inline-flex items-center gap-2"
        >
          <Info className="w-[18px] h-[18px]" aria-hidden="true" />
          What do the statuses mean?
        </button>
      </div>

      {guideOpen ? (
        <section className="bg-white border border-[#E5E7EB] rounded-[16px] px-[22px] py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3.5 animate-fds-up">
          {STATUS_GUIDE.map((g) => (
            <div key={g.status} className="flex flex-col gap-1.5 items-start">
              <StatusBadge status={g.status} />
              <span className="text-[13px] leading-[1.5] text-[#3A3A3A]">{g.description}</span>
            </div>
          ))}
        </section>
      ) : null}

      <section className="bg-white border border-[#E5E7EB] rounded-[16px] overflow-hidden">
        <div
          role="tablist"
          aria-label="Referral channel"
          className="flex gap-1 px-4 border-b border-[#E5E7EB] overflow-x-auto"
        >
          {(
            [
              { k: 'all', label: 'All referrals', count: counts.all, Icon: null },
              { k: 'online', label: 'Online', count: counts.online, Icon: Globe },
              { k: 'walkin', label: 'Walk-in', count: counts.walkin, Icon: Store },
            ] as const
          ).map((t) => {
            const on = tab === t.k
            const Icon = t.Icon
            return (
              <button
                key={t.k}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => {
                  setTab(t.k)
                  setPage(1)
                }}
                className={`h-12 px-3.5 border-0 border-b-2 bg-transparent cursor-pointer inline-flex items-center gap-2 text-[14px] whitespace-nowrap transition-colors ${
                  on
                    ? 'border-[#512728] text-[#512728] font-bold'
                    : 'border-transparent text-[#5C5C5C] font-semibold hover:text-[#1F1F1F]'
                }`}
              >
                {Icon ? <Icon className="w-4 h-4" aria-hidden="true" /> : null}
                {t.label}
                <span
                  className={`text-[12px] font-bold px-2 py-0.5 rounded-full ${
                    on ? 'bg-[#F6E8DC] text-[#512728]' : 'bg-[#F2F3F5] text-[#5C5C5C]'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="px-4 py-3.5 flex flex-wrap gap-2.5 items-center border-b border-[#F0F1F3]">
          <label className="flex-1 basis-[240px] h-[42px] border border-[#D2D5DA] rounded-[10px] flex items-center gap-2 px-3 bg-white">
            <Search className="w-4 h-4 text-[#5C5C5C] shrink-0" aria-hidden="true" />
            <span className="sr-only">Search</span>
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setPage(1)
              }}
              placeholder="Search order reference or last 4 digits"
              className="flex-1 min-w-0 border-0 outline-none text-[14px] bg-transparent"
            />
          </label>

          <label className="inline-flex items-center gap-2 h-[42px] border border-[#D2D5DA] rounded-[10px] pl-3 pr-1 text-[13px] font-semibold text-[#5C5C5C] bg-white">
            Date
            <select
              value={dateF}
              onChange={(e) => {
                setDateF(e.target.value as 'all' | '7' | '30' | '90')
                setPage(1)
              }}
              className="h-[38px] border-0 bg-transparent text-[14px] font-bold text-[#1F1F1F] cursor-pointer outline-none"
            >
              <option value="all">All time</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 3 months</option>
            </select>
          </label>

          <label className="inline-flex items-center gap-2 h-[42px] border border-[#D2D5DA] rounded-[10px] pl-3 pr-1 text-[13px] font-semibold text-[#5C5C5C] bg-white">
            Status
            <select
              value={statusF}
              onChange={(e) => {
                setStatusF(e.target.value as 'all' | CommissionStatus)
                setPage(1)
              }}
              className="h-[38px] border-0 bg-transparent text-[14px] font-bold text-[#1F1F1F] cursor-pointer outline-none"
            >
              <option value="all">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Under review">Under review</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Paid">Paid</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Reversed">Reversed</option>
              <option value="Invalid">Invalid</option>
            </select>
          </label>

          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="h-[42px] px-2.5 border-0 bg-transparent text-[14px] font-bold text-[#A15A20] cursor-pointer"
            >
              Clear filters
            </button>
          ) : null}
        </div>

        {loading && !data ? (
          <div role="status" aria-label="Loading referrals" className="p-4 flex flex-col gap-4">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <span className="h-3 w-36 rounded-[6px] animate-fds-shimmer" />
                <span className="h-3 w-20 rounded-[6px] bg-[#F2F3F5]" />
                <span className="h-3 w-28 rounded-[6px] bg-[#F2F3F5]" />
                <span className="ml-auto h-6 w-24 rounded-[6px] bg-[#F2F3F5]" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="flex flex-col items-center text-center gap-2.5 px-6 py-14">
            <span className="w-14 h-14 rounded-full bg-[#FDECEA] text-[#A1281C] flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </span>
            <b className="text-[16px]">We couldn’t load your referrals</b>
            <span className="text-[14px] text-[#5C5C5C] max-w-[400px] leading-[1.55]">{error}</span>
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="h-11 px-4 rounded-[10px] border border-[#D2D5DA] bg-white text-[14px] font-bold cursor-pointer mt-1"
            >
              Try again
            </button>
          </div>
        ) : rows.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-[14px]">
                <thead>
                  <tr className="bg-[#F8F9FA] text-left">
                    <th scope="col" className="px-4 py-3 text-[12px] font-bold text-[#5C5C5C]">
                      Order reference
                    </th>
                    <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C]">
                      Channel
                    </th>
                    <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C]">
                      Date
                    </th>
                    <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C]">
                      Customer
                    </th>
                    <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C]">
                      Purchase
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C] text-right"
                    >
                      Commission
                    </th>
                    <th scope="col" className="px-4 py-3 text-[12px] font-bold text-[#5C5C5C]">
                      Commission status
                    </th>
                    <th scope="col" className="px-4 py-3 w-10">
                      <span className="sr-only">Details</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const isNoComm = r.status === 'Cancelled' || r.status === 'Invalid'
                    return (
                      <tr
                        key={r.ref}
                        onClick={() => setSelected(r)}
                        className="border-t border-[#F0F1F3] h-[62px] cursor-pointer hover:bg-[#FCF6F1]/70 transition-colors"
                      >
                        <td className="px-4">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelected(r)
                            }}
                            className="border-0 bg-transparent p-0 font-mono-code text-[13px] font-semibold text-[#1F1F1F] cursor-pointer underline decoration-[#D2D5DA] underline-offset-[3px]"
                          >
                            {r.ref}
                          </button>
                        </td>
                        <td className="px-3">
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            {r.ch === 'Online' ? (
                              <Globe className="w-4 h-4 text-[#5C5C5C]" />
                            ) : (
                              <Store className="w-4 h-4 text-[#5C5C5C]" />
                            )}
                            {r.ch}
                          </span>
                        </td>
                        <td className="px-3 text-[#3A3A3A] whitespace-nowrap">
                          {r.day} {r.date}
                        </td>
                        <td className="px-3 font-mono-code text-[13px] text-[#3A3A3A]">{r.cust}</td>
                        <td className="px-3 text-[#3A3A3A] whitespace-nowrap">
                          {purchaseLabel(r.p)} · {r.rate}%
                        </td>
                        <td
                          className={`px-3 text-right font-bold tabular-nums whitespace-nowrap ${
                            isNoComm
                              ? 'text-[#5C5C5C] line-through'
                              : r.status === 'Reversed'
                              ? 'text-[#5B3A9A]'
                              : 'text-[#1F1F1F]'
                          }`}
                        >
                          {isNoComm ? '₦0.00' : formatNgn(r.comm)}
                        </td>
                        <td className="px-4 py-2">
                          <div className="flex flex-col gap-0.5 items-start">
                            <StatusBadge status={r.status} />
                            <span className="text-[12px] text-[#5C5C5C] max-w-[240px] truncate">
                              {r.why}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 text-[#5C5C5C]">
                          <ChevronRight className="w-[18px] h-[18px]" />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 border-t border-[#E5E7EB]">
              <span className="text-[13px] text-[#5C5C5C]">
                Showing{' '}
                <b className="text-[#1F1F1F]">
                  {(currentPage - 1) * 10 + 1}–{Math.min(currentPage * 10, total)}
                </b>{' '}
                of <b className="text-[#1F1F1F]">{total}</b> itemised referrals
              </span>
              <nav aria-label="Pagination" className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                  className="w-9 h-9 rounded-[8px] border border-[#E5E7EB] bg-white disabled:opacity-45 inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPage(n)}
                    aria-current={n === currentPage ? 'page' : undefined}
                    className={`min-w-[36px] h-9 px-1.5 rounded-[8px] text-[13px] font-bold cursor-pointer ${
                      n === currentPage
                        ? 'bg-[#512728] text-white border border-[#512728]'
                        : 'bg-white text-[#1F1F1F] border border-[#E5E7EB]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={currentPage >= pageCount}
                  onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                  aria-label="Next page"
                  className="w-9 h-9 rounded-[8px] border border-[#E5E7EB] bg-white disabled:opacity-45 inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </nav>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center text-center gap-2.5 px-6 py-14">
            <span className="w-14 h-14 rounded-full bg-[#F2F3F5] text-[#5C5C5C] flex items-center justify-center">
              <Search className="w-6 h-6" />
            </span>
            <b className="text-[16px]">No referrals match these filters</b>
            <span className="text-[14px] text-[#5C5C5C] max-w-[380px] leading-[1.55]">
              Try another date range or status, or clear the filters to see all your referrals.
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="h-11 px-4 rounded-[10px] border border-[#D2D5DA] bg-white text-[14px] font-bold cursor-pointer mt-1"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      <p className="m-0 flex items-center gap-2 text-[13px] text-[#5C5C5C]">
        <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
        To protect customers’ privacy, you see a masked customer ID only. Names, phone numbers and
        addresses are never shown.
      </p>

      {selected ? (
        <>
          <div onClick={() => setSelected(null)} className="fixed inset-0 z-30 bg-[#1F1414]/40" />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-title"
            className="fixed top-0 right-0 bottom-0 z-40 w-[480px] max-w-full bg-white shadow-[-24px_0_48px_-12px_rgba(16,24,40,0.22)] flex flex-col animate-fds-slide"
          >
            <div className="px-6 py-5 border-b border-[#E5E7EB] flex justify-between items-start gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
                  Referral · {selected.ch}
                </span>
                <span id="drawer-title" className="font-mono-code text-[18px] font-semibold">
                  {selected.ref}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close details"
                className="w-10 h-10 rounded-[10px] border border-[#E5E7EB] bg-white cursor-pointer inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-[22px] flex flex-col gap-5">
              <div
                className="rounded-[14px] p-4 flex flex-col gap-2"
                style={{ backgroundColor: getStatusSoftBg(selected.status) }}
              >
                <div className="self-start">
                  <StatusBadge status={selected.status} />
                </div>
                <span className="text-[14px] leading-[1.55] text-[#1F1F1F]">{selected.why}</span>
              </div>

              <div className="flex flex-col border border-[#E5E7EB] rounded-[14px] overflow-hidden">
                <div className="flex gap-3 px-3.5 py-3 border-b border-[#F0F1F3]">
                  <span className="shrink-0 w-7 h-7 rounded-[8px] bg-[#F8F9FA] text-[#512728] flex items-center justify-center">
                    <ShieldCheck className="w-[15px] h-[15px]" />
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <b className="text-[13px]">Why this rate ({selected.rate}%)?</b>
                    <span className="text-[13px] leading-[1.5] text-[#3A3A3A]">
                      This is customer {selected.cust}’s {purchaseLabel(selected.p)} under Standard
                      2026 rates.
                    </span>
                  </div>
                </div>
                <div className="flex gap-3 px-3.5 py-3">
                  <span className="shrink-0 w-7 h-7 rounded-[8px] bg-[#F8F9FA] text-[#512728] flex items-center justify-center">
                    <HelpCircle className="w-[15px] h-[15px]" />
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <b className="text-[13px]">How is the amount calculated?</b>
                    <span className="text-[13px] leading-[1.5] text-[#3A3A3A]">
                      {selected.rate}% of {formatNgn(selected.base)} product subtotal (after
                      discounts, delivery excluded).
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-baseline pb-4 border-b border-[#F0F1F3]">
                <span className="text-[14px] font-bold">Commission</span>
                <span className="font-display text-[28px] font-semibold tabular-nums">
                  {selected.status === 'Cancelled' || selected.status === 'Invalid'
                    ? '₦0.00'
                    : formatNgn(selected.comm)}
                </span>
              </div>

              <dl className="m-0 grid grid-cols-[minmax(110px,170px)_minmax(0,1fr)] gap-x-4 gap-y-3 text-[14px]">
                <dt className="text-[#5C5C5C]">Order date</dt>
                <dd className="m-0 font-semibold">
                  {selected.day} {selected.date}
                </dd>
                <dt className="text-[#5C5C5C]">Channel</dt>
                <dd className="m-0 font-semibold">
                  {selected.ch === 'Online' ? 'Online (fendolfish.com)' : 'Walk-in (FENDOL outlet)'}
                </dd>
                <dt className="text-[#5C5C5C]">Customer</dt>
                <dd className="m-0 font-mono-code font-semibold">{selected.cust}</dd>
                <dt className="text-[#5C5C5C]">Customer’s purchase</dt>
                <dd className="m-0 font-semibold">{purchaseLabel(selected.p)}</dd>
                <dt className="text-[#5C5C5C]">Commissionable amount</dt>
                <dd className="m-0 font-semibold tabular-nums">
                  {formatNgn(selected.base)}{' '}
                  <span className="block font-normal text-[#5C5C5C] text-[12px]">
                    product subtotal after discounts, excl. delivery
                  </span>
                </dd>
                <dt className="text-[#5C5C5C]">Commission rate</dt>
                <dd className="m-0 font-semibold">{selected.rate}% · Standard 2026</dd>
              </dl>

              <div className="flex flex-col gap-3">
                <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
                  Timeline
                </span>
                <ol className="list-none m-0 p-0 flex flex-col">
                  {buildTimeline(selected).map((step, idx, arr) => (
                    <li key={step.t} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <span
                          className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
                          style={{ backgroundColor: step.dotBg }}
                        />
                        {idx < arr.length - 1 ? (
                          <span className="w-0.5 flex-1 min-h-[22px] bg-[#E5E7EB]" />
                        ) : null}
                      </div>
                      <div className="flex flex-col gap-0.5 pb-3.5">
                        <b className="text-[14px]" style={{ color: step.color }}>
                          {step.t}
                        </b>
                        <span className="text-[13px] text-[#5C5C5C]">{step.when}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {selected.wdr ? (
                <Link
                  href="/agent/payments"
                  className="flex justify-between items-center border border-[#E5E7EB] hover:bg-[#F8F9FA] rounded-[12px] px-3.5 py-3 text-[#1F1F1F]"
                >
                  <span className="text-[13px] text-[#5C5C5C]">Included in withdrawal</span>
                  <span className="font-mono-code text-[13px] font-semibold text-[#A15A20]">
                    {selected.wdr} →
                  </span>
                </Link>
              ) : null}

              <div className="flex gap-2.5 bg-[#F8F9FA] rounded-[12px] px-3.5 py-3 text-[13px] leading-[1.5] text-[#3A3A3A]">
                <Lock className="w-4 h-4 text-[#5C5C5C] shrink-0 mt-0.5" />
                <span>
                  Customer details, products and staff information are kept private. Questions about
                  this order? Contact FENDOL support and quote{' '}
                  <b className="font-mono-code">{selected.ref}</b>.
                </span>
              </div>
            </div>
          </aside>
        </>
      ) : null}
    </>
  )
}

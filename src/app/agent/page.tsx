'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  Banknote,
  Calendar,
  Check,
  Clock,
  Globe,
  MessageCircle,
  Share2,
  Store,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { getAgentOverview, type OverviewResponse } from '@/api/portal'
import { useAgentSession } from '@/context/AgentSessionContext'
import { ACTIVITY_CHART_SERIES, computeBalances, SAMPLE_REFERRALS } from '@/lib/fendol-data'
import { formatNgn } from '@/lib/validation'
import { StatusBadge } from '@/components/StatusBadge'

type RangeKey = keyof typeof ACTIVITY_CHART_SERIES

export default function AgentOverviewPage() {
  const { agent, isNewAgentView, setIsNewAgentView, flash } = useAgentSession()
  const [range, setRange] = useState<RangeKey>('3m')
  const [customOpen, setCustomOpen] = useState(false)
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const [linkCopied, setLinkCopied] = useState(false)
  const [codeCopied, setCodeCopied] = useState(false)
  const [data, setData] = useState<OverviewResponse | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getAgentOverview(range, controller.signal)
      .then((res) => setData(res))
      .catch(() => {})
    return () => controller.abort()
  }, [range])

  const fallbackBal = computeBalances()
  const balances = data?.balances ?? {
    earned: fallbackBal.earned,
    available: fallbackBal.available,
    pending: fallbackBal.pending,
    pendingCount: fallbackBal.pendingCount,
    confirmedGross: fallbackBal.confirmedGross,
    confirmedUnpaid: fallbackBal.confirmedUnpaid,
    reversal: fallbackBal.reversal,
    inFlight: fallbackBal.inFlight,
    withdrawn: fallbackBal.withdrawn,
    paidCount: 5,
  }
  const series = data?.chart.series ?? {
    caption: ACTIVITY_CHART_SERIES[range].caption,
    labels: [...ACTIVITY_CHART_SERIES[range].labels],
    online: [...ACTIVITY_CHART_SERIES[range].online],
    walkin: [...ACTIVITY_CHART_SERIES[range].walkin],
  }
  const recentReferrals = data?.recentReferrals ?? SAMPLE_REFERRALS.slice(0, 5)
  const windowOpen = (data?.windowMode ?? 'open') === 'open'

  const periodOn = series.online.reduce((a, b) => a + b, 0)
  const periodWk = series.walkin.reduce((a, b) => a + b, 0)
  const periodTotal = periodOn + periodWk

  const maxY = Math.max(4, ...series.online, ...series.walkin)
  const yStep = Math.ceil(maxY / 4)
  const yTop = yStep * 4

  const chartPoints = (values: readonly number[]) => {
    const n = values.length
    const left = 36
    const right = 704
    const top = 12
    const bottom = 212
    return values
      .map((v, i) => {
        const x = n <= 1 ? (left + right) / 2 : left + (i / (n - 1)) * (right - left)
        const y = bottom - (v / yTop) * (bottom - top)
        return `${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')
  }

  const xPct = (idx: number) => {
    const n = series.labels.length
    const left = 36 / 720
    const right = 704 / 720
    const ratio = n <= 1 ? 0.5 : idx / (n - 1)
    return `${((left + ratio * (right - left)) * 100).toFixed(2)}%`
  }

  const copyToClipboard = (text: string, which: 'link' | 'code') => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {})
    }
    if (which === 'link') {
      setLinkCopied(true)
      flash('Referral link copied', `${agent.referralLink} is on your clipboard.`)
      setTimeout(() => setLinkCopied(false), 2000)
    } else {
      setCodeCopied(true)
      flash('Referral code copied', `${agent.referralCode} is on your clipboard.`)
      setTimeout(() => setCodeCopied(false), 2000)
    }
  }

  if (isNewAgentView) {
    return (
      <>
        <div className="flex flex-wrap justify-between items-end gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="m-0 text-[28px] leading-9 font-bold tracking-[-0.01em]">Overview</h1>
            <p className="m-0 text-[15px] text-[#5C5C5C]">
              Welcome aboard! Share your link or code to record your first referral.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsNewAgentView(false)}
            className="h-10 px-3.5 rounded-[10px] border border-[#D2D5DA] bg-white text-[13px] font-bold text-[#3A3A3A] cursor-pointer hover:bg-[#F8F9FA]"
          >
            View active agent dashboard
          </button>
        </div>

        <section className="bg-[#512728] text-white rounded-[20px] p-6 sm:p-7 flex flex-wrap items-center justify-between gap-6">
          <div className="flex flex-col gap-2 max-w-[580px]">
            <h2 className="m-0 font-display text-[26px] font-bold">
              You’re all set, {agent.firstName}
            </h2>
            <p className="m-0 text-[15px] leading-[1.6] text-[#F6E8DC]">
              Your account is active. Share your referral link with online shoppers or give your
              code to walk-in customers, and add your payout bank details in Settings whenever
              you’re ready.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/agent/link"
              className="h-11 px-5 rounded-[10px] bg-white text-[#512728] font-bold text-[14px] inline-flex items-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              Share my link
            </Link>
            <Link
              href="/agent/settings?tab=payout"
              className="h-11 px-5 rounded-[10px] border border-[#7A3F40] text-white font-bold text-[14px] inline-flex items-center"
            >
              Add bank details
            </Link>
          </div>
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total earnings', val: '₦0.00', ctx: 'Confirmed + pending commission' },
            { label: 'Available to withdraw', val: '₦0.00', ctx: 'Confirmed and ready for payout' },
            { label: 'Pending commission', val: '₦0.00', ctx: '0 referrals awaiting verification' },
            { label: 'Total withdrawn', val: '₦0.00', ctx: '0 completed payouts' },
          ].map((k) => (
            <div
              key={k.label}
              className="bg-white border border-[#E5E7EB] rounded-[16px] p-5 flex flex-col gap-2.5"
            >
              <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
                {k.label}
              </span>
              <span className="font-display text-[30px] leading-[34px] font-semibold tabular-nums">
                {k.val}
              </span>
              <span className="text-[13px] text-[#5C5C5C]">{k.ctx}</span>
            </div>
          ))}
        </div>

        <section className="bg-white border border-[#E5E7EB] rounded-[16px] p-8 text-center flex flex-col items-center gap-3">
          <span className="w-14 h-14 rounded-full bg-[#FCF6F1] text-[#A15A20] flex items-center justify-center">
            <Activity className="w-6 h-6" />
          </span>
          <h2 className="m-0 text-[18px] font-bold">No referrals yet</h2>
          <p className="m-0 text-[14px] text-[#5C5C5C] max-w-[420px] leading-[1.6]">
            As soon as someone buys using your link or code, the order will appear here with its
            channel, commission rate and status.
          </p>
          <Link
            href="/agent/link"
            className="h-11 px-5 rounded-[10px] bg-[#A15A20] text-white font-bold text-[14px] inline-flex items-center gap-2 mt-1"
          >
            Go to My Referral Link
          </Link>
        </section>
      </>
    )
  }

  const kpis = [
    {
      label: 'Total earnings',
      value: formatNgn(balances.earned),
      ctx: 'All verified & pending commissions minus reversals',
      href: '/agent/earnings',
      bg: '#FCF6F1',
      fg: '#A15A20',
      Icon: Wallet,
    },
    {
      label: 'Available to withdraw',
      value: formatNgn(balances.available),
      ctx:
        balances.inFlight > 0
          ? `${formatNgn(balances.inFlight)} held in active withdrawal`
          : `Confirmed ${formatNgn(balances.confirmedUnpaid)} − reversal ${formatNgn(balances.reversal)}`,
      href: '/agent/withdrawals',
      bg: '#E6F4EC',
      fg: '#1E6B43',
      Icon: Banknote,
    },
    {
      label: 'Pending commission',
      value: formatNgn(balances.pending),
      ctx: `${balances.pendingCount} referrals awaiting verification`,
      href: '/agent/activity',
      bg: '#FFF6E0',
      fg: '#7A4B00',
      Icon: Clock,
    },
    {
      label: 'Total withdrawn',
      value: formatNgn(balances.withdrawn),
      ctx: `${balances.paidCount} completed bank transfers`,
      href: '/agent/payments',
      bg: '#E8F0FB',
      fg: '#1D4E89',
      Icon: TrendingUp,
    },
  ]

  const perfTiles = [
    { label: 'Total referrals', value: '128', ctx: '84 online · 44 walk-in', color: '#512728', Icon: Activity },
    { label: 'Successful', value: '114', ctx: '22 confirmed · 92 paid', color: '#1E6B43', Icon: Check },
    { label: 'Pending', value: String(balances.pendingCount), ctx: 'Incl. 1 under review', color: '#7A4B00', Icon: Clock },
    { label: 'Online orders', value: '84', ctx: '66% of all referrals', color: '#A15A20', Icon: Globe },
    { label: 'Walk-in sales', value: '44', ctx: '34% of all referrals', color: '#1D4E89', Icon: Store },
  ]

  return (
    <>
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[28px] leading-9 font-bold tracking-[-0.01em]">Overview</h1>
          <p className="m-0 text-[15px] text-[#5C5C5C]">
            Your referrals and earnings since you joined on {agent.joinedDate}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsNewAgentView(true)}
            className="h-11 px-3.5 rounded-[10px] border border-[#D2D5DA] bg-white hover:bg-[#F8F9FA] text-[13px] font-bold text-[#3A3A3A] cursor-pointer"
          >
            Preview new-agent view
          </button>
          <Link
            href="/agent/link"
            className="h-11 px-[18px] rounded-[10px] bg-[#A15A20] hover:bg-[#84481A] text-white inline-flex items-center gap-2 text-[14px] font-bold transition-colors"
          >
            <Share2 className="w-[18px] h-[18px]" aria-hidden="true" />
            Share my link
          </Link>
        </div>
      </div>

      {/* Withdrawal Window Banner */}
      <div
        role="note"
        className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[14px] px-[18px] py-3.5 border ${
          windowOpen
            ? 'bg-[#E6F4EC] border-[#BFE0CC]'
            : 'bg-[#FFF6E0] border-[#F3DFA8]'
        }`}
      >
        <span
          className="shrink-0 w-9 h-9 rounded-[10px] bg-white flex items-center justify-center"
          style={{ color: windowOpen ? '#1E6B43' : '#7A4B00' }}
        >
          {windowOpen ? (
            <Calendar className="w-[18px] h-[18px]" aria-hidden="true" />
          ) : (
            <Clock className="w-[18px] h-[18px]" aria-hidden="true" />
          )}
        </span>
        <div className="flex-1 basis-[320px] flex flex-col gap-0.5">
          <b className="text-[15px]" style={{ color: windowOpen ? '#1E6B43' : '#7A4B00' }}>
            {windowOpen ? 'The withdrawal window is open' : 'The withdrawal window is closed'}
          </b>
          <span className="text-[14px] text-[#1F1F1F]">
            {windowOpen ? (
              <>
                Requests close <b>Wed 18 Nov 2026 at 17:00 WAT</b>. You have{' '}
                <b className="tabular-nums">{formatNgn(balances.available)}</b> available to
                withdraw.
              </>
            ) : (
              'Next window opens Mon 23 Nov 2026 at 09:00 WAT.'
            )}
          </span>
        </div>
        <Link
          href="/agent/withdrawals"
          className={`h-10 px-4 rounded-[10px] text-white inline-flex items-center text-[14px] font-bold transition-colors ${
            windowOpen ? 'bg-[#1E6B43] hover:bg-[#175534]' : 'bg-[#7A4B00] hover:bg-[#5E3A00]'
          }`}
        >
          {windowOpen ? 'Request a withdrawal' : 'View schedule'}
        </Link>
      </div>

      {/* KPI Summary & Trace Bar */}
      <section aria-label="Financial summary" className="flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((k) => {
            const Icon = k.Icon
            return (
              <Link
                key={k.label}
                href={k.href}
                className="bg-white border border-[#E5E7EB] hover:border-[#D2D5DA] rounded-[16px] p-5 flex flex-col gap-3 shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
                    {k.label}
                  </span>
                  <span
                    className="w-[34px] h-[34px] rounded-[10px] flex items-center justify-center"
                    style={{ backgroundColor: k.bg, color: k.fg }}
                  >
                    <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                  </span>
                </div>
                <span className="font-display text-[30px] leading-[34px] font-semibold tabular-nums text-[#1F1F1F]">
                  {k.value}
                </span>
                <span className="text-[13px] leading-[1.45] text-[#5C5C5C]">{k.ctx}</span>
              </Link>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-[18px] gap-y-2.5 bg-white border border-[#E5E7EB] rounded-[14px] px-4 py-3">
          <div className="flex-1 basis-[280px] flex gap-0.5 h-2.5 rounded-[4px] overflow-hidden">
            <span style={{ flex: Math.max(1, balances.pending) }} className="bg-[#EDCFB6]" />
            <span style={{ flex: Math.max(1, balances.available) }} className="bg-[#C0692A]" />
            <span style={{ flex: Math.max(1, balances.withdrawn) }} className="bg-[#512728]" />
          </div>
          <span className="text-[13px] text-[#3A3A3A] tabular-nums">
            Pending {formatNgn(balances.pending, 0)} + Available {formatNgn(balances.available, 0)}{' '}
            {balances.inFlight > 0 ? `+ In-flight ${formatNgn(balances.inFlight, 0)} ` : ''}+
            Withdrawn {formatNgn(balances.withdrawn, 0)} ={' '}
            <b>Total earnings {formatNgn(balances.earned, 0)}</b> ·{' '}
            <Link
              href="/agent/earnings#trace"
              className="font-bold text-[#A15A20] hover:text-[#84481A]"
            >
              See the trace
            </Link>
          </span>
        </div>
      </section>

      {/* Chart + Share & Earn Row */}
      <div className="flex flex-wrap gap-5 items-stretch">
        <section className="flex-[2] basis-[520px] min-w-0 bg-white border border-[#E5E7EB] rounded-[16px] p-[22px] flex flex-col gap-4 relative">
          <div className="flex flex-wrap justify-between items-start gap-3">
            <div>
              <h2 className="m-0 text-[18px] font-bold">Referral activity</h2>
              <p className="m-0 mt-0.5 text-[13px] text-[#5C5C5C]">{series.caption}</p>
            </div>

            <div
              role="group"
              aria-label="Date range"
              className="inline-flex flex-wrap p-1 bg-[#F2F3F5] rounded-[12px] gap-0.5"
            >
              {(
                [
                  ['7d', '7D'],
                  ['30d', '30D'],
                  ['3m', '3M'],
                  ['all', 'All'],
                  ['custom', 'Custom'],
                ] as const
              ).map(([k, label]) => {
                const on = range === k
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      if (k === 'custom') {
                        setCustomOpen((v) => !v)
                      } else {
                        setRange(k)
                        setCustomOpen(false)
                        setHoverIdx(null)
                      }
                    }}
                    className={`h-8 px-2.5 rounded-[8px] border-0 text-[12px] font-bold cursor-pointer transition-all ${
                      on
                        ? 'bg-white text-[#1F1F1F] shadow-[0_1px_2px_rgba(16,24,40,0.1)]'
                        : 'bg-transparent text-[#5C5C5C]'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>

          {customOpen ? (
            <div className="absolute top-[70px] right-[22px] z-10 w-[290px] bg-white border border-[#E5E7EB] rounded-[14px] shadow-[0_6px_16px_-4px_rgba(16,24,40,0.14)] p-4 flex flex-col gap-3 animate-fds-up">
              <b className="text-[14px]">Custom date range</b>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1 text-[12px] font-semibold text-[#5C5C5C]">
                  From
                  <span className="h-10 border border-[#D2D5DA] rounded-[10px] flex items-center px-2.5 text-[14px] font-semibold text-[#1F1F1F]">
                    28 Sep 2026
                  </span>
                </div>
                <div className="flex flex-col gap-1 text-[12px] font-semibold text-[#5C5C5C]">
                  To
                  <span className="h-10 border border-[#D2D5DA] rounded-[10px] flex items-center px-2.5 text-[14px] font-semibold text-[#1F1F1F]">
                    1 Nov 2026
                  </span>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCustomOpen(false)}
                  className="h-9 px-3 rounded-[9px] border border-[#D2D5DA] bg-white text-[13px] font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRange('custom')
                    setCustomOpen(false)
                    setHoverIdx(null)
                  }}
                  className="h-9 px-3.5 rounded-[9px] border-0 bg-[#A15A20] text-white text-[13px] font-bold cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-x-6 gap-y-2 items-baseline">
            <span className="font-display text-[28px] font-semibold tabular-nums">
              {periodTotal}
            </span>
            <span className="text-[14px] text-[#5C5C5C]">referrals in this period</span>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold">
              <span className="w-3.5 h-[3px] rounded-[2px] bg-[#C0692A]" />
              Online {periodOn}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold">
              <span className="w-3.5 h-[3px] rounded-[2px] bg-[#2A78D6]" />
              Walk-in {periodWk}
            </span>
          </div>

          <div className="relative w-full" onMouseLeave={() => setHoverIdx(null)}>
            <svg
              role="img"
              aria-label={`Referral activity chart: ${periodTotal} referrals`}
              viewBox="0 0 720 220"
              preserveAspectRatio="none"
              className="w-full h-[220px] block overflow-visible"
            >
              {[12, 62, 112, 162].map((y) => (
                <line key={y} x1="36" x2="704" y1={y} y2={y} stroke="#EEF0F3" strokeWidth="1" />
              ))}
              <line x1="36" x2="704" y1="212" y2="212" stroke="#D2D5DA" strokeWidth="1" />

              {hoverIdx !== null ? (
                <line
                  x1={36 + (hoverIdx / Math.max(1, series.labels.length - 1)) * (704 - 36)}
                  x2={36 + (hoverIdx / Math.max(1, series.labels.length - 1)) * (704 - 36)}
                  y1="12"
                  y2="212"
                  stroke="#A3A3A3"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
              ) : null}

              <polyline
                points={chartPoints(series.walkin)}
                fill="none"
                stroke="#2A78D6"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
              <polyline
                points={chartPoints(series.online)}
                fill="none"
                stroke="#C0692A"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            <div
              aria-hidden="true"
              className="absolute left-0 top-0 w-7 h-[220px] text-[11px] text-[#5C5C5C] text-right tabular-nums"
            >
              <span className="absolute right-0 top-[4px]">{yStep * 4}</span>
              <span className="absolute right-0 top-[54px]">{yStep * 3}</span>
              <span className="absolute right-0 top-[104px]">{yStep * 2}</span>
              <span className="absolute right-0 top-[154px]">{yStep}</span>
              <span className="absolute right-0 top-[204px]">0</span>
            </div>

            <div className="absolute top-0 h-[212px] left-[5%] right-[2.2%] flex">
              {series.labels.map((lbl, idx) => (
                <div
                  key={lbl}
                  onMouseEnter={() => setHoverIdx(idx)}
                  className="flex-1 h-full cursor-crosshair"
                />
              ))}
            </div>

            {hoverIdx !== null ? (
              <div
                className="absolute top-0 z-10 pointer-events-none bg-[#1F1F1F] text-white rounded-[10px] px-3 py-2.5 text-[12px] flex flex-col gap-1 min-w-[140px] shadow-[0_6px_16px_-4px_rgba(16,24,40,0.3)]"
                style={{
                  left: xPct(hoverIdx),
                  transform:
                    hoverIdx > series.labels.length * 0.65
                      ? 'translateX(-105%)'
                      : 'translateX(8px)',
                }}
              >
                <b>{series.labels[hoverIdx]}</b>
                <span className="flex justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-[2px] bg-[#C0692A]" /> Online
                  </span>
                  <b>{series.online[hoverIdx]}</b>
                </span>
                <span className="flex justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-[2px] bg-[#2A78D6]" /> Walk-in
                  </span>
                  <b>{series.walkin[hoverIdx]}</b>
                </span>
              </div>
            ) : null}

            <div aria-hidden="true" className="relative h-5 mt-1.5">
              {series.labels.map((lbl, idx) => {
                const showLabel =
                  series.labels.length <= 7 || idx % 2 === 0 || idx === series.labels.length - 1
                if (!showLabel) return null
                return (
                  <span
                    key={lbl}
                    className="absolute -translate-x-1/2 text-[11px] text-[#5C5C5C] whitespace-nowrap"
                    style={{ left: xPct(idx) }}
                  >
                    {lbl}
                  </span>
                )
              })}
            </div>
          </div>
        </section>

        {/* Share & Earn Quick Card */}
        <section className="flex-1 basis-[320px] min-w-0 bg-white border border-[#E5E7EB] rounded-[16px] p-[22px] flex flex-col gap-4">
          <div>
            <h2 className="m-0 text-[18px] font-bold">Share &amp; earn</h2>
            <p className="m-0 mt-0.5 text-[13px] text-[#5C5C5C]">
              Use the link for online shoppers and the code for walk-in customers.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
              Referral link
            </span>
            <div className="flex items-center gap-2 h-12 bg-[#F8F9FA] border border-[#E5E7EB] rounded-[12px] pl-3 pr-1.5">
              <span className="flex-1 min-w-0 truncate font-mono-code text-[13px] font-semibold">
                {agent.referralLink}
              </span>
              <button
                type="button"
                onClick={() => copyToClipboard(`https://${agent.referralLink}`, 'link')}
                className={`shrink-0 h-9 px-3 rounded-[9px] border-0 cursor-pointer text-[13px] font-bold transition-colors ${
                  linkCopied
                    ? 'bg-[#E6F4EC] text-[#1E6B43]'
                    : 'bg-[#A15A20] hover:bg-[#84481A] text-white'
                }`}
              >
                {linkCopied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
              Referral code
            </span>
            <div className="flex items-stretch bg-[#FCF6F1] border-[1.5px] border-dashed border-[#E0AE86] rounded-[12px] overflow-hidden">
              <span className="flex-1 px-3.5 py-3 font-mono-code text-[19px] font-semibold text-[#512728] tracking-[0.03em]">
                {agent.referralCode}
              </span>
              <button
                type="button"
                onClick={() => copyToClipboard(agent.referralCode, 'code')}
                className={`shrink-0 px-3.5 border-0 cursor-pointer text-[13px] font-bold transition-colors ${
                  codeCopied
                    ? 'bg-[#E6F4EC] text-[#1E6B43]'
                    : 'bg-transparent text-[#84481A] border-l-[1.5px] border-dashed border-[#E0AE86] hover:bg-[#F6E8DC]'
                }`}
              >
                {codeCopied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-auto">
            <button
              type="button"
              onClick={() =>
                flash('Opening WhatsApp…', 'Choose a chat or group to share your link.', 'info')
              }
              className="h-11 rounded-[10px] border-0 bg-[#1F7A4D] hover:bg-[#175F3B] text-white text-[14px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <MessageCircle className="w-[18px] h-[18px]" aria-hidden="true" />
              WhatsApp
            </button>
            <Link
              href="/agent/link"
              className="h-11 rounded-[10px] border border-[#D2D5DA] bg-white hover:bg-[#F8F9FA] text-[#1F1F1F] text-[14px] font-bold inline-flex items-center justify-center transition-colors"
            >
              More ways to share
            </Link>
          </div>
        </section>
      </div>

      {/* Referral Performance Strip */}
      <section className="bg-white border border-[#E5E7EB] rounded-[16px] p-[22px] flex flex-col gap-4">
        <div className="flex flex-wrap justify-between items-baseline gap-2">
          <h2 className="m-0 text-[18px] font-bold">Referral performance</h2>
          <span className="text-[13px] text-[#5C5C5C]">
            All time · since 3 Jun 2026 · 114 successful + 9 pending + 5 not qualifying = 128
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {perfTiles.map((p) => {
            const Icon = p.Icon
            return (
              <Link
                key={p.label}
                href="/agent/activity"
                className="border border-[#F0F1F3] bg-[#F8F9FA] hover:bg-[#F2F3F5] rounded-[12px] px-4 py-3.5 flex flex-col gap-1.5 transition-colors"
              >
                <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#3A3A3A]">
                  <Icon className="w-4 h-4 shrink-0" style={{ color: p.color }} aria-hidden="true" />
                  {p.label}
                </span>
                <span className="font-display text-[26px] font-semibold tabular-nums text-[#1F1F1F]">
                  {p.value}
                </span>
                <span className="text-[12px] text-[#5C5C5C]">{p.ctx}</span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Recent Activity Table */}
      <section className="bg-white border border-[#E5E7EB] rounded-[16px] overflow-hidden">
        <div className="px-[22px] py-[18px] flex justify-between items-center gap-3 border-b border-[#E5E7EB]">
          <h2 className="m-0 text-[18px] font-bold">Recent activity</h2>
          <Link
            href="/agent/activity"
            className="text-[14px] font-bold text-[#A15A20] hover:text-[#84481A] inline-flex items-center min-h-[40px]"
          >
            View all referrals
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-[14px]">
            <thead>
              <tr className="bg-[#F8F9FA] text-left">
                <th scope="col" className="px-[22px] py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Order reference
                </th>
                <th scope="col" className="px-4 py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Channel
                </th>
                <th scope="col" className="px-4 py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Date
                </th>
                <th scope="col" className="px-4 py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Customer
                </th>
                <th scope="col" className="px-4 py-3 text-[12px] font-bold text-[#5C5C5C] text-right">
                  Commission
                </th>
                <th scope="col" className="px-[22px] py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Commission status
                </th>
              </tr>
            </thead>
            <tbody>
              {recentReferrals.map((r) => (
                <tr key={r.ref} className="border-t border-[#F0F1F3] h-[60px] hover:bg-[#FBF8F4]/60">
                  <td className="px-[22px]">
                    <Link
                      href={`/agent/activity?ref=${r.ref}`}
                      className="font-mono-code text-[13px] font-semibold text-[#1F1F1F] hover:text-[#A15A20]"
                    >
                      {r.ref}
                    </Link>
                  </td>
                  <td className="px-4">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      {r.ch === 'Online' ? (
                        <Globe className="w-4 h-4 text-[#5C5C5C]" />
                      ) : (
                        <Store className="w-4 h-4 text-[#5C5C5C]" />
                      )}
                      {r.ch}
                    </span>
                  </td>
                  <td className="px-4 text-[#3A3A3A] whitespace-nowrap">
                    {r.day} {r.date}
                  </td>
                  <td className="px-4 font-mono-code text-[13px] text-[#3A3A3A]">{r.cust}</td>
                  <td className="px-4 text-right font-bold tabular-nums">{formatNgn(r.comm)}</td>
                  <td className="px-[22px] py-2">
                    <div className="flex flex-col gap-0.5 items-start">
                      <StatusBadge status={r.status} />
                      <span className="text-[12px] text-[#5C5C5C] max-w-[260px] truncate">
                        {r.why}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Download, X } from 'lucide-react'
import { getAgentPayments, type PaymentsResponse } from '@/api/portal'
import { useAgentSession } from '@/context/AgentSessionContext'
import type { WithdrawalRecord } from '@/lib/fendol-data'
import { formatNgn } from '@/lib/validation'
import { StatusBadge } from '@/components/StatusBadge'

export default function AgentPaymentsPage() {
  const { payoutAccount, flash } = useAgentSession()
  const [filter, setFilter] = useState<'all' | 'Paid' | 'Rejected'>('all')
  const [selected, setSelected] = useState<WithdrawalRecord | null>(null)
  const [data, setData] = useState<PaymentsResponse | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getAgentPayments(filter, controller.signal)
      .then((res) => setData(res))
      .catch(() => {})
    return () => controller.abort()
  }, [filter])

  const rows = data?.items ?? []
  const account = data?.payoutAccount ?? payoutAccount
  const summary = data?.summary ?? {
    paidTotal: 0,
    paidCount: 0,
    latestPaidAmount: 0,
    latestPaidNote: 'No payouts yet',
    rejectedCount: 0,
    rejectedTotal: 0,
  }
  const includedCommissions = selected ? data?.commissionsByWithdrawal[selected.ref] ?? [] : []

  return (
    <>
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[28px] leading-9 font-bold tracking-[-0.01em]">
            Payment history
          </h1>
          <p className="m-0 text-[15px] text-[#5C5C5C]">
            Every payout FENDOL has made to you, with transfer references.
          </p>
        </div>
        <Link
          href="/agent/withdrawals"
          className="h-11 px-[18px] rounded-[10px] bg-[#A15A20] hover:bg-[#84481A] text-white inline-flex items-center text-[14px] font-bold transition-colors"
        >
          Request a withdrawal
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total paid out',
            value: formatNgn(summary.paidTotal),
            ctx: `${summary.paidCount} completed bank transfers`,
          },
          {
            label: 'Last payout',
            value: formatNgn(summary.latestPaidAmount),
            ctx: summary.latestPaidNote,
          },
          {
            label: 'Payout account',
            value: account.bankName || 'Not added',
            ctx: account.bankName
              ? `Account ${account.accountNumberMasked} · ${account.status}`
              : 'Add bank details in Settings',
          },
          {
            label: 'Rejected requests',
            value: String(summary.rejectedCount),
            ctx: `${formatNgn(summary.rejectedTotal)} returned to balance`,
          },
        ].map((k) => (
          <div
            key={k.label}
            className="bg-white border border-[#E5E7EB] rounded-[16px] p-5 flex flex-col gap-2.5"
          >
            <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
              {k.label}
            </span>
            <span className="font-display text-[28px] leading-[1.15] font-semibold tabular-nums">
              {k.value}
            </span>
            <span className="text-[13px] text-[#5C5C5C]">{k.ctx}</span>
          </div>
        ))}
      </div>

      {/* Payments Table */}
      <section className="bg-white border border-[#E5E7EB] rounded-[16px] overflow-hidden">
        <div className="px-[18px] py-3.5 flex flex-wrap justify-between items-center gap-3 border-b border-[#F0F1F3]">
          <div
            role="group"
            aria-label="Filter by request status"
            className="inline-flex p-1 bg-[#F2F3F5] rounded-[12px] gap-0.5"
          >
            {(
              [
                ['all', 'All'],
                ['Paid', 'Paid'],
                ['Rejected', 'Rejected'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={filter === k}
                onClick={() => setFilter(k)}
                className={`h-8 px-3 rounded-[8px] border-0 text-[13px] font-bold cursor-pointer ${
                  filter === k
                    ? 'bg-white text-[#1F1F1F] shadow-[0_1px_2px_rgba(16,24,40,0.1)]'
                    : 'bg-transparent text-[#5C5C5C]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="text-[13px] text-[#5C5C5C]">
            Processed by FENDOL Finance · manual bank transfer
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px] border-collapse text-[14px]">
            <thead>
              <tr className="bg-[#F8F9FA] text-left">
                <th scope="col" className="px-[18px] py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Payment date
                </th>
                <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Withdrawal reference
                </th>
                <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C] text-right">
                  Amount
                </th>
                <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Paid to
                </th>
                <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Payment reference
                </th>
                <th scope="col" className="px-3 py-3 text-[12px] font-bold text-[#5C5C5C]">
                  Request status
                </th>
                <th scope="col" className="px-[18px] py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((w) => {
                const isRej = w.status === 'Rejected'
                return (
                  <tr
                    key={w.ref}
                    className={`border-t border-[#F0F1F3] min-h-[60px] ${
                      isRej ? 'bg-[#FFFDFD]' : 'bg-white'
                    }`}
                  >
                    <td className="px-[18px] py-3 whitespace-nowrap font-semibold">{w.proc}</td>
                    <td className="px-3 font-mono-code text-[13px] font-semibold">{w.ref}</td>
                    <td
                      className={`px-3 text-right font-bold tabular-nums ${
                        isRej ? 'text-[#5C5C5C] line-through' : 'text-[#1F1F1F]'
                      }`}
                    >
                      {formatNgn(w.amt)}
                    </td>
                    <td className="px-3 text-[#3A3A3A] whitespace-nowrap">
                      {account.bankName} {account.accountNumberMasked}
                    </td>
                    <td className="px-3 font-mono-code text-[13px] text-[#3A3A3A]">
                      {w.payRef || '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-col gap-1 items-start">
                        <StatusBadge status={w.status} />
                        {isRej ? (
                          <span className="text-[12px] leading-[1.45] text-[#3A3A3A] max-w-[260px]">
                            {w.note}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-[18px] text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(w)}
                        className="h-9 px-3 rounded-[9px] border border-[#D2D5DA] bg-white hover:bg-[#F8F9FA] text-[13px] font-bold cursor-pointer"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Payment Detail Drawer */}
      {selected ? (
        <>
          <div onClick={() => setSelected(null)} className="fixed inset-0 z-30 bg-[#1F1414]/40" />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="pay-title"
            className="fixed top-0 right-0 bottom-0 z-40 w-[500px] max-w-full bg-white shadow-[-24px_0_48px_-12px_rgba(16,24,40,0.22)] flex flex-col animate-fds-slide"
          >
            <div className="px-6 py-5 border-b border-[#E5E7EB] flex justify-between items-start gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
                  Withdrawal
                </span>
                <span id="pay-title" className="font-mono-code text-[18px] font-semibold">
                  {selected.ref}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close"
                className="w-10 h-10 rounded-[10px] border border-[#E5E7EB] bg-white cursor-pointer inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-[22px] flex flex-col gap-5">
              <div className="flex justify-between items-center gap-3">
                <span className="font-display text-[32px] font-semibold tabular-nums">
                  {formatNgn(selected.amt)}
                </span>
                <StatusBadge status={selected.status} />
              </div>

              {selected.status === 'Rejected' ? (
                <div
                  role="note"
                  className="bg-[#FDECEA] border border-[#F1C2BC] rounded-[12px] px-4 py-3.5 text-[14px] leading-[1.55] flex flex-col gap-2"
                >
                  <span>
                    <b>Why it was rejected:</b> {selected.note}
                  </span>
                </div>
              ) : null}

              <dl className="m-0 grid grid-cols-[minmax(100px,150px)_minmax(0,1fr)] gap-x-4 gap-y-3 text-[14px]">
                <dt className="text-[#5C5C5C]">Requested</dt>
                <dd className="m-0 font-semibold">{selected.req}</dd>
                <dt className="text-[#5C5C5C]">
                  {selected.status === 'Rejected' ? 'Reviewed' : 'Paid'}
                </dt>
                <dd className="m-0 font-semibold">{selected.proc}</dd>
                <dt className="text-[#5C5C5C]">Paid to</dt>
                <dd className="m-0 font-semibold">
                  {account.bankName} · {account.accountName} ({account.accountNumberMasked})
                </dd>
                <dt className="text-[#5C5C5C]">Payment reference</dt>
                <dd className="m-0 font-mono-code font-semibold">{selected.payRef || '—'}</dd>
                <dt className="text-[#5C5C5C]">Processed by</dt>
                <dd className="m-0 font-semibold">FENDOL Finance</dd>
              </dl>

              {selected.status === 'Paid' ? (
                <div className="flex flex-col gap-2.5">
                  <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
                    Commissions included · {selected.count || includedCommissions.length}
                  </span>
                  <div className="border border-[#E5E7EB] rounded-[12px] overflow-hidden">
                    {includedCommissions.map((item) => (
                      <div
                        key={item.ref}
                        className="flex justify-between gap-3 px-3.5 py-2.5 border-b border-[#F0F1F3] text-[13px]"
                      >
                        <span className="font-mono-code font-semibold">{item.ref}</span>
                        <span className="text-[#5C5C5C] flex-1 truncate">
                          {item.ch} · {item.rate}%
                        </span>
                        <b className="tabular-nums">{formatNgn(item.comm)}</b>
                      </div>
                    ))}
                    <div className="flex justify-between px-3.5 py-3 text-[14px] bg-[#F8F9FA]">
                      <b>Total paid</b>
                      <b className="tabular-nums">{formatNgn(selected.amt)}</b>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        window.location.href = `/api/agent/payments/${encodeURIComponent(
                          selected.ref
                        )}/receipt`
                      }
                      flash(
                        'Receipt downloading',
                        `Payment receipt for ${selected.ref} (${selected.payRef || 'transfer'}) saved.`
                      )
                    }}
                    className="h-[46px] rounded-[10px] border border-[#D2D5DA] bg-white hover:bg-[#F8F9FA] text-[14px] font-bold cursor-pointer inline-flex items-center justify-center gap-2 mt-1"
                  >
                    <Download className="w-4 h-4" />
                    Download payment receipt
                  </button>
                </div>
              ) : null}
            </div>
          </aside>
        </>
      ) : null}
    </>
  )
}

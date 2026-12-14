import { NextRequest, NextResponse } from 'next/server'
import { buildEmptyMonthly, COMMISSION_LADDER } from '@/lib/fendol-data'
import { loadLiveAgentData } from '@/lib/server/referral-api'
import { computeServerBalances, readPortalState } from '@/lib/server/store'
import { formatNgn, purchaseLabel } from '@/lib/validation'

export async function GET(request: NextRequest) {
  const state = readPortalState()
  const sp = request.nextUrl.searchParams
  const q = (sp.get('q') || '').trim().toLowerCase()
  const dateF = sp.get('date') || 'all'
  const statusF = sp.get('status') || 'all'
  const page = Math.max(1, Number(sp.get('page') || 1))
  const pageSize = Math.min(50, Math.max(1, Number(sp.get('pageSize') || 10)))

  const live = await loadLiveAgentData(request)
  if (live) {
    const combined = live.referrals.map((r) => ({
      ref: r.ref,
      sub: r.cust,
      date: `${r.day} ${r.date}`,
      ch: r.ch,
      baseF: formatNgn(r.base),
      pS: purchaseLabel(r.p),
      rateF: `${r.rate}%`,
      amt: r.status === 'Cancelled' || r.status === 'Invalid' ? '₦0.00' : formatNgn(r.comm),
      amtNum: r.status === 'Cancelled' || r.status === 'Invalid' ? 0 : r.comm,
      status: r.status,
      month: (r.date.split(' ')[1] || '').toLowerCase(),
      isReversal: false,
    }))
    const filtered = combined.filter((row) => {
      if (dateF !== 'all' && row.month !== dateF) return false
      if (statusF !== 'all' && row.status !== statusF) return false
      if (q && !row.ref.toLowerCase().includes(q) && !row.sub.toLowerCase().includes(q)) return false
      return true
    })
    const total = filtered.length
    const pageCount = Math.max(1, Math.ceil(total / pageSize))
    const safePage = Math.min(page, pageCount)
    const items = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

    return NextResponse.json({
      balances: {
        ...live.balances,
        balanced: true,
      },
      trace: {
        pendingRecs: live.referrals.filter((r) => r.status === 'Pending' || r.status === 'Under review'),
        confRecs: live.referrals.filter((r) => r.status === 'Confirmed'),
        earlierConfirmed: { count: 0, amount: 0 },
        reversals: [],
        paidWdrs: live.withdrawals,
        paidCommissionCount: live.referrals.filter((r) => r.status === 'Paid').length,
      },
      monthly: live.monthly,
      ladder: live.ladder,
      ledger: {
        items,
        total,
        page: safePage,
        pageSize,
        pageCount,
      },
    })
  }

  const B = computeServerBalances(state)

  const combined = [
    ...state.reversals.map((rev) => ({
      ref: rev.ref,
      sub: `Reversal of ${rev.of}`,
      date: `${rev.day} ${rev.date}`,
      ch: 'Adjustment',
      baseF: '—',
      pS: 'Refund',
      rateF: '—',
      amt: formatNgn(-rev.amount),
      amtNum: -rev.amount,
      status: 'Reversed' as const,
      month: 'nov',
      isReversal: true,
    })),
    ...state.referrals.map((r) => ({
      ref: r.ref,
      sub: r.cust,
      date: `${r.day} ${r.date}`,
      ch: r.ch,
      baseF: formatNgn(r.base),
      pS: purchaseLabel(r.p),
      rateF: `${r.rate}%`,
      amt: r.status === 'Cancelled' || r.status === 'Invalid' ? '₦0.00' : formatNgn(r.comm),
      amtNum: r.status === 'Cancelled' || r.status === 'Invalid' ? 0 : r.comm,
      status: r.status,
      month: r.date.includes('Nov') ? 'nov' : 'oct',
      isReversal: false,
    })),
  ]

  const filtered = combined.filter((row) => {
    if (dateF !== 'all' && row.month !== dateF) return false
    if (statusF !== 'all' && row.status !== statusF) return false
    if (q && !row.ref.toLowerCase().includes(q)) return false
    return true
  })

  const total = filtered.length
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(page, pageCount)
  const items = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  return NextResponse.json({
    balances: {
      earned: B.earned,
      available: B.available,
      pending: B.pending,
      pendingCount: B.pendingCount,
      confirmedGross: B.confirmedGross,
      confirmedUnpaid: B.confirmedUnpaid,
      reversal: B.reversal,
      inFlight: B.inFlight,
      withdrawn: B.withdrawn,
      balanced: B.check.identity,
    },
    trace: {
      pendingRecs: B.trace.pendingRecs,
      confRecs: B.trace.confRecs,
      earlierConfirmed: B.trace.earlier.confirmed,
      reversals: state.reversals,
      paidWdrs: B.trace.paidWdrs,
      paidCommissionCount: B.trace.paidRecs.length + B.trace.earlier.paid.count,
    },
    monthly: buildEmptyMonthly(),
    ladder: COMMISSION_LADDER,
    ledger: {
      items,
      total,
      page: safePage,
      pageSize,
      pageCount,
    },
  })
}

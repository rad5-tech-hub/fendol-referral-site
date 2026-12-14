import { NextRequest, NextResponse } from 'next/server'
import { loadLiveAgentData } from '@/lib/server/referral-api'
import { readPortalState } from '@/lib/server/store'

export async function GET(request: NextRequest) {
  const state = readPortalState()
  const statusF = request.nextUrl.searchParams.get('status') || 'all'
  const live = await loadLiveAgentData(request)

  const sourceWithdrawals = live ? live.withdrawals : state.withdrawals
  const sourceReferrals = live ? live.referrals : state.referrals

  const filtered = sourceWithdrawals.filter((w) =>
    statusF === 'all' ? true : w.status === statusF
  )

  const paidRows = sourceWithdrawals.filter((w) => w.status === 'Paid')
  const paidTotal = paidRows.reduce((s, w) => s + w.amt, 0)
  const rejectedRows = sourceWithdrawals.filter((w) => w.status === 'Rejected')
  const latestPaid = paidRows[0] || null

  const commissionsByWithdrawal: Record<string, typeof state.referrals> = {}
  for (const w of filtered) {
    commissionsByWithdrawal[w.ref] = sourceReferrals.filter((r) => r.wdr === w.ref)
  }

  return NextResponse.json({
    payoutAccount: state.payoutAccount,
    summary: {
      paidTotal,
      paidCount: paidRows.length,
      latestPaidAmount: latestPaid?.amt ?? 0,
      latestPaidNote: latestPaid ? `${latestPaid.proc} · ${latestPaid.payRef || latestPaid.ref}` : 'No payouts yet',
      rejectedCount: rejectedRows.length,
      rejectedTotal: rejectedRows.reduce((s, w) => s + w.amt, 0),
    },
    items: filtered,
    commissionsByWithdrawal,
  })
}

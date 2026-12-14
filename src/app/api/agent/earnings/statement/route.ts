import { NextRequest, NextResponse } from 'next/server'
import { readPortalState } from '@/lib/server/store'

export async function GET(request: NextRequest) {
  const state = readPortalState()
  const monthFilter = request.nextUrl.searchParams.get('month') || 'all'

  const header = [
    'Reference',
    'Date',
    'Channel',
    'Customer',
    'Purchase No',
    'Commissionable Amount (NGN)',
    'Rate (%)',
    'Commission (NGN)',
    'Status',
    'Notes',
  ]

  const rows = [
    ...state.reversals.map((rev) => [
      rev.ref,
      `${rev.day} ${rev.date}`,
      'Adjustment',
      rev.of,
      '-',
      '0.00',
      '0',
      (-rev.amount).toFixed(2),
      'Reversed',
      rev.reason,
    ]),
    ...state.referrals
      .filter((r) => (monthFilter === 'nov' ? r.date.includes('Nov') : true))
      .map((r) => [
        r.ref,
        `${r.day} ${r.date}`,
        r.ch,
        r.cust,
        String(r.p),
        r.base.toFixed(2),
        String(r.rate),
        r.status === 'Cancelled' || r.status === 'Invalid' ? '0.00' : r.comm.toFixed(2),
        r.status,
        r.why,
      ]),
  ]

  const csv = [header, ...rows]
    .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    .join('\r\n')

  const filename =
    monthFilter === 'nov'
      ? `fendol-statement-nov-2026-${state.agent.agentId}.csv`
      : `fendol-commission-statement-${state.agent.agentId}.csv`

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}

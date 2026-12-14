import { NextRequest, NextResponse } from 'next/server'
import type { ChartRangeKey } from '@/lib/fendol-data'
import { buildLiveChartSeries, loadLiveAgentData } from '@/lib/server/referral-api'
import { computeServerBalances, getUnreadCount, readPortalState } from '@/lib/server/store'

const VALID_RANGES: ChartRangeKey[] = ['7d', '30d', '3m', 'all', 'custom']

export async function GET(request: NextRequest) {
  const state = readPortalState()
  const rangeParam = (request.nextUrl.searchParams.get('range') || '3m') as ChartRangeKey
  const range: ChartRangeKey = VALID_RANGES.includes(rangeParam) ? rangeParam : '3m'

  const live = await loadLiveAgentData(request)
  if (live) {
    return NextResponse.json({
      agent: state.agent,
      windowMode: state.windowMode,
      unreadCount: getUnreadCount(state),
      balances: live.balances,
      chart: {
        range,
        series: buildLiveChartSeries(live.referrals, range),
      },
      performance: live.performance,
      recentReferrals: live.referrals.slice(0, 5),
    })
  }

  const balances = computeServerBalances(state)
  const confirmedCount = state.referrals.filter((r) => r.status === 'Confirmed').length
  const paidCount = state.referrals.filter((r) => r.status === 'Paid').length
  const onlineCount = state.referrals.filter((r) => r.ch === 'Online').length
  const walkinCount = state.referrals.filter((r) => r.ch === 'Walk-in').length

  return NextResponse.json({
    agent: state.agent,
    windowMode: state.windowMode,
    unreadCount: getUnreadCount(state),
    balances: {
      earned: balances.earned,
      available: balances.available,
      pending: balances.pending,
      pendingCount: balances.pendingCount,
      confirmedGross: balances.confirmedGross,
      confirmedUnpaid: balances.confirmedUnpaid,
      reversal: balances.reversal,
      inFlight: balances.inFlight,
      withdrawn: balances.withdrawn,
      paidCount: state.withdrawals.filter((w) => w.status === 'Paid').length,
    },
    chart: {
      range,
      series: buildLiveChartSeries(state.referrals, range),
    },
    performance: {
      totalReferrals: state.referrals.length,
      successful: confirmedCount + paidCount,
      confirmed: confirmedCount,
      paid: paidCount,
      pending: balances.pendingCount,
      online: onlineCount,
      walkin: walkinCount,
    },
    recentReferrals: state.referrals.slice(0, 5),
  })
}

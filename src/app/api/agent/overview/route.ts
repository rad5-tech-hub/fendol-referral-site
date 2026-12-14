import { NextRequest, NextResponse } from 'next/server'
import { ACTIVITY_CHART_SERIES } from '@/lib/fendol-data'
import { buildLiveChartSeries, loadLiveAgentData } from '@/lib/server/referral-api'
import { computeServerBalances, getUnreadCount, readPortalState } from '@/lib/server/store'

type RangeKey = keyof typeof ACTIVITY_CHART_SERIES

export async function GET(request: NextRequest) {
  const state = readPortalState()
  const rangeParam = (request.nextUrl.searchParams.get('range') || '3m') as RangeKey
  const range: RangeKey = rangeParam in ACTIVITY_CHART_SERIES ? rangeParam : '3m'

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
      series: ACTIVITY_CHART_SERIES[range],
    },
    performance: {
      totalReferrals: 128,
      successful: 114,
      confirmed: 22,
      paid: 92,
      pending: balances.pendingCount,
      online: 84,
      walkin: 44,
    },
    recentReferrals: state.referrals.slice(0, 5),
  })
}

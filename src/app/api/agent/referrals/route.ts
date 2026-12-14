import { NextRequest, NextResponse } from 'next/server'
import { loadLiveAgentData } from '@/lib/server/referral-api'
import { readPortalState } from '@/lib/server/store'

const MONTH_IDX: Record<string, number> = {
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  May: 4,
  Jun: 5,
  Jul: 6,
  Aug: 7,
  Sep: 8,
  Oct: 9,
  Nov: 10,
  Dec: 11,
}

function parseRefDate(dateStr: string): Date {
  const [d, m, y] = dateStr.split(' ')
  return new Date(Number(y), MONTH_IDX[m] ?? 0, Number(d))
}

export async function GET(request: NextRequest) {
  const state = readPortalState()
  const live = await loadLiveAgentData(request)
  const sp = request.nextUrl.searchParams
  const tab = sp.get('tab') || 'all'
  const statusF = sp.get('status') || 'all'
  const dateF = sp.get('date') || 'all'
  const q = (sp.get('q') || '').trim().toLowerCase()
  const page = Math.max(1, Number(sp.get('page') || 1))
  const pageSize = Math.min(50, Math.max(1, Number(sp.get('pageSize') || 10)))

  const sourceList = live ? live.referrals : state.referrals
  const referenceNow = new Date()

  let list = sourceList.filter(
    (r) => tab === 'all' || (tab === 'online' ? r.ch === 'Online' : r.ch === 'Walk-in')
  )
  if (statusF !== 'all') list = list.filter((r) => r.status === statusF)
  if (dateF !== 'all') {
    const days = Number(dateF)
    if (!Number.isNaN(days)) {
      list = list.filter((r) => (referenceNow.getTime() - parseRefDate(r.date).getTime()) / 864e5 <= days)
    }
  }
  if (q) {
    list = list.filter(
      (r) =>
        r.ref.toLowerCase().includes(q) ||
        r.cust.toLowerCase().includes(q)
    )
  }

  const total = list.length
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(page, pageCount)
  const items = list.slice((safePage - 1) * pageSize, safePage * pageSize)

  return NextResponse.json({
    items,
    total,
    page: safePage,
    pageSize,
    pageCount,
    counts: live
      ? {
          all: live.performance.totalReferrals,
          online: live.performance.online,
          walkin: live.performance.walkin,
        }
      : {
          all: sourceList.length,
          online: sourceList.filter((r) => r.ch === 'Online').length,
          walkin: sourceList.filter((r) => r.ch === 'Walk-in').length,
        },
  })
}

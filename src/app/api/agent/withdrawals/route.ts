import { NextRequest, NextResponse } from 'next/server'
import { loadLiveAgentData } from '@/lib/server/referral-api'
import {
  computeServerBalances,
  formatTodayShort,
  readPortalState,
  writePortalState,
} from '@/lib/server/store'

const MIN_WITHDRAWAL = 5000
const MAX_WITHDRAWAL = 250000

export async function GET(request: NextRequest) {
  const state = readPortalState()
  const live = await loadLiveAgentData(request)
  if (live) {
    return NextResponse.json({
      windowMode: state.windowMode,
      payoutAccount: state.payoutAccount,
      limits: {
        min: MIN_WITHDRAWAL,
        max: MAX_WITHDRAWAL,
        fee: 0,
      },
      balances: {
        available: live.balances.available,
        pending: live.balances.pending,
        confirmedUnpaid: live.balances.confirmedUnpaid,
        reversal: live.balances.reversal,
        inFlight: live.balances.inFlight,
        withdrawn: live.balances.withdrawn,
      },
      activeRequest: null,
      history: live.withdrawals,
    })
  }
  const balances = computeServerBalances(state)
  const activeRequest =
    state.withdrawals.find((w) => w.status === 'Pending' || w.status === 'Approved') || null

  return NextResponse.json({
    windowMode: state.windowMode,
    payoutAccount: state.payoutAccount,
    limits: {
      min: MIN_WITHDRAWAL,
      max: MAX_WITHDRAWAL,
      fee: 0,
    },
    balances: {
      available: balances.available,
      pending: balances.pending,
      confirmedUnpaid: balances.confirmedUnpaid,
      reversal: balances.reversal,
      inFlight: balances.inFlight,
      withdrawn: balances.withdrawn,
    },
    activeRequest,
    history: state.withdrawals,
  })
}

export async function POST(request: NextRequest) {
  const state = readPortalState()
  if (state.windowMode === 'closed') {
    return NextResponse.json(
      { error: 'The withdrawal window is currently closed.', code: 'WINDOW_CLOSED' },
      { status: 400 }
    )
  }

  let body: { amount?: number }
  try {
    body = (await request.json()) as { amount?: number }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.', code: 'VALIDATION_ERROR' }, { status: 400 })
  }

  const amount = Number(body.amount)
  const balances = computeServerBalances(state)

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: 'Enter a valid amount to withdraw.', code: 'VALIDATION_ERROR' },
      { status: 400 }
    )
  }
  if (amount < MIN_WITHDRAWAL) {
    return NextResponse.json(
      { error: `Minimum withdrawal is ₦${MIN_WITHDRAWAL.toLocaleString('en-US')}.`, code: 'VALIDATION_ERROR' },
      { status: 400 }
    )
  }
  if (amount > MAX_WITHDRAWAL) {
    return NextResponse.json(
      { error: `Maximum single withdrawal is ₦${MAX_WITHDRAWAL.toLocaleString('en-US')}.`, code: 'VALIDATION_ERROR' },
      { status: 400 }
    )
  }
  if (amount > balances.available) {
    return NextResponse.json(
      {
        error: `Exceeds your available balance of ₦${balances.available.toLocaleString('en-US', {
          minimumFractionDigits: 2,
        })}.`,
        code: 'INSUFFICIENT_BALANCE',
      },
      { status: 400 }
    )
  }

  const nextNum = 41 + state.withdrawals.filter((w) => w.ref.startsWith('WDR-2611-004')).length
  const ref = `WDR-2611-00${nextNum}`
  const record = {
    ref,
    amt: Math.round(amount * 100) / 100,
    req: formatTodayShort(),
    proc: 'Pending review',
    status: 'Pending' as const,
    note: 'Submitted to FENDOL Finance for review.',
  }

  state.withdrawals.unshift(record)
  state.notifications.unshift({
    id: `n-${Date.now()}`,
    category: 'withdrawals',
    title: `Withdrawal requested · ${ref}`,
    body: `₦${record.amt.toLocaleString('en-US', { minimumFractionDigits: 2 })} submitted to FENDOL Finance.`,
    when: 'Just now',
    group: 'Today',
    href: '/agent/withdrawals',
    icon: 'cal',
    iconBg: '#E8F0FB',
    iconFg: '#1D4E89',
    defaultUnread: true,
  })
  writePortalState(state)

  const nextBalances = computeServerBalances(state)
  return NextResponse.json(
    {
      message: 'Withdrawal request submitted.',
      request: record,
      balances: {
        available: nextBalances.available,
        pending: nextBalances.pending,
        confirmedUnpaid: nextBalances.confirmedUnpaid,
        reversal: nextBalances.reversal,
        inFlight: nextBalances.inFlight,
        withdrawn: nextBalances.withdrawn,
      },
      history: state.withdrawals,
    },
    { status: 201 }
  )
}

export async function PATCH(request: NextRequest) {
  const state = readPortalState()
  const body = (await request.json().catch(() => ({}))) as { windowMode?: 'open' | 'closed' }
  if (body.windowMode === 'open' || body.windowMode === 'closed') {
    state.windowMode = body.windowMode
    writePortalState(state)
  }
  return NextResponse.json({ windowMode: state.windowMode })
}

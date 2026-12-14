import { NextRequest, NextResponse } from 'next/server'
import type { WithdrawalStatus } from '@/lib/fendol-data'
import {
  computeServerBalances,
  readPortalState,
  updateWithdrawalStatusInState,
  writePortalState,
} from '@/lib/server/store'

const VALID_STATUSES: WithdrawalStatus[] = ['Pending', 'Approved', 'Paid', 'Rejected']

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ ref: string }> }
) {
  const { ref } = await context.params
  const body = (await request.json().catch(() => ({}))) as { status?: WithdrawalStatus }

  if (!body.status || !VALID_STATUSES.includes(body.status)) {
    return NextResponse.json(
      { error: 'Invalid withdrawal status.', code: 'VALIDATION_ERROR' },
      { status: 400 }
    )
  }

  const state = readPortalState()
  const updated = updateWithdrawalStatusInState(state, ref, body.status)
  if (!updated) {
    return NextResponse.json(
      { error: `Withdrawal ${ref} not found.`, code: 'NOT_FOUND' },
      { status: 404 }
    )
  }

  writePortalState(state)
  const balances = computeServerBalances(state)

  return NextResponse.json({
    message: `Withdrawal ${ref} updated to ${body.status}.`,
    request: updated,
    balances: {
      available: balances.available,
      pending: balances.pending,
      confirmedUnpaid: balances.confirmedUnpaid,
      reversal: balances.reversal,
      inFlight: balances.inFlight,
      withdrawn: balances.withdrawn,
    },
    history: state.withdrawals,
  })
}

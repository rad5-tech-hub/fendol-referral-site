import fs from 'node:fs'
import path from 'node:path'
import {
  DEFAULT_AGENT,
  EARLIER_RECORDS,
  SAMPLE_NOTIFICATIONS,
  SAMPLE_REFERRALS,
  SAMPLE_REVERSALS,
  SAMPLE_WITHDRAWALS,
  type AgentNotification,
  type AgentProfile,
  type ReferralRecord,
  type ReversalRecord,
  type WithdrawalRecord,
  type WithdrawalStatus,
} from '@/lib/fendol-data'

export interface PayoutAccountRecord {
  bankName: string
  accountName: string
  accountNumberMasked: string
  status: 'Verified' | 'Pending verification'
}

export interface DeviceSessionRecord {
  id: string
  dev: string
  where: string
  current: boolean
}

export interface SecurityEventRecord {
  t: string
  when: string
  ref: string
}

export interface NotificationPrefs {
  ref: [boolean, boolean, boolean]
  conf: [boolean, boolean, boolean]
  window: [boolean, boolean, boolean]
  news: [boolean, boolean, boolean]
}

export interface AccountHistoryEntry {
  t: string
  when: string
}

export interface PersistedPortalState {
  agent: AgentProfile
  payoutAccount: PayoutAccountRecord
  acctHistory: AccountHistoryEntry[]
  phoneVerified: boolean
  sessions: DeviceSessionRecord[]
  secLog: SecurityEventRecord[]
  prefs: NotificationPrefs
  windowMode: 'open' | 'closed'
  referrals: ReferralRecord[]
  withdrawals: WithdrawalRecord[]
  reversals: ReversalRecord[]
  notifications: AgentNotification[]
  readNotificationIds: string[]
}

const DATA_FILE = path.join(process.cwd(), '.fendol-portal-state.json')

function createInitialState(): PersistedPortalState {
  return {
    agent: { ...DEFAULT_AGENT },
    payoutAccount: {
      bankName: 'GTBank',
      accountName: 'Chioma Adeyemi',
      accountNumberMasked: '••••••4417',
      status: 'Verified',
    },
    acctHistory: [
      { t: 'GTBank (••••••4417) verified for payouts', when: 'Tue 3 Nov 2026' },
      { t: 'Initial payout account added', when: 'Fri 4 Sep 2026' },
    ],
    phoneVerified: false,
    sessions: [
      { id: 'current', dev: 'Chrome on Windows', where: 'Lagos, NG · Active now', current: true },
      { id: 'android', dev: 'Chrome on Android', where: 'Lagos, NG · Yesterday', current: false },
      { id: 'ipad', dev: 'Safari on iPad', where: 'Ibadan, NG · 11 Nov 2026', current: false },
    ],
    secLog: [
      { t: 'Successful login (Chrome on Windows)', when: 'Today, 08:52', ref: 'SEC-9412' },
      { t: 'Payout account verified', when: 'Tue 3 Nov 2026', ref: 'SEC-9104' },
      { t: 'Account created', when: 'Wed 3 Jun 2026', ref: 'SEC-4012' },
    ],
    prefs: {
      ref: [true, true, false],
      conf: [true, true, false],
      window: [true, true, true],
      news: [true, false, false],
    },
    windowMode: 'open',
    referrals: [...SAMPLE_REFERRALS],
    withdrawals: [...SAMPLE_WITHDRAWALS],
    reversals: [...SAMPLE_REVERSALS],
    notifications: [...SAMPLE_NOTIFICATIONS],
    readNotificationIds: [],
  }
}

export function readPortalState(): PersistedPortalState {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8')
      const parsed = JSON.parse(raw) as Partial<PersistedPortalState>
      return { ...createInitialState(), ...parsed }
    }
  } catch {
    // Fall back to fresh initial state if file is unreadable
  }
  const initial = createInitialState()
  writePortalState(initial)
  return initial
}

export function writePortalState(state: PersistedPortalState): void {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf8')
  } catch {
    // Ignore disk write errors in read-only environments
  }
}

export function computeServerBalances(state: PersistedPortalState) {
  const sum = (nums: number[]) => nums.reduce((a, b) => a + b, 0)
  const pendingRecs = state.referrals.filter(
    (r) => r.status === 'Pending' || r.status === 'Under review'
  )
  const confRecs = state.referrals.filter((r) => r.status === 'Confirmed')
  const paidRecs = state.referrals.filter(
    (r) => r.status === 'Paid' || (r.status === 'Reversed' && Boolean(r.paid))
  )

  const pending = sum(pendingRecs.map((r) => r.comm))
  const confirmedGross = sum(confRecs.map((r) => r.comm)) + EARLIER_RECORDS.confirmed.amount
  const reversal = sum(state.reversals.map((x) => x.amount))
  const paidComm = sum(paidRecs.map((r) => r.comm)) + EARLIER_RECORDS.paid.amount

  const baselinePaidRefs = new Set(
    SAMPLE_WITHDRAWALS.filter((w) => w.status === 'Paid').map((w) => w.ref)
  )
  const newlyPaid = sum(
    state.withdrawals
      .filter((w) => w.status === 'Paid' && !baselinePaidRefs.has(w.ref))
      .map((w) => w.amt)
  )
  const inFlight = sum(
    state.withdrawals
      .filter((w) => w.status === 'Pending' || w.status === 'Approved')
      .map((w) => w.amt)
  )
  const paidWdr = sum(
    state.withdrawals.filter((w) => w.status === 'Paid').map((w) => w.amt)
  )

  const confirmedUnpaid = Math.max(0, confirmedGross - newlyPaid)
  const available = Math.max(0, confirmedUnpaid - reversal - inFlight)
  const withdrawn = paidWdr
  const earned = pending + confirmedUnpaid + paidComm + newlyPaid - reversal

  return {
    pending,
    pendingCount: pendingRecs.length,
    confirmedGross,
    confirmedUnpaid,
    reversal,
    inFlight,
    available,
    withdrawn,
    paidComm,
    paidWdr,
    earned,
    check: {
      settled: paidComm + newlyPaid === paidWdr,
      identity: earned === pending + available + inFlight + withdrawn,
    },
    trace: {
      pendingRecs,
      confRecs,
      paidRecs,
      earlier: EARLIER_RECORDS,
      paidWdrs: state.withdrawals.filter((w) => w.status === 'Paid'),
    },
  }
}

export function formatTodayShort(): string {
  return 'Tue 17 Nov 2026'
}

export function getUnreadCount(state: PersistedPortalState): number {
  return state.notifications.filter(
    (n) => n.defaultUnread && !state.readNotificationIds.includes(n.id)
  ).length
}

export function updateWithdrawalStatusInState(
  state: PersistedPortalState,
  ref: string,
  nextStatus: WithdrawalStatus
): WithdrawalRecord | null {
  const target = state.withdrawals.find((w) => w.ref === ref)
  if (!target) return null
  target.status = nextStatus
  if (nextStatus === 'Approved') {
    target.approved = 'Wed 18 Nov 2026'
    target.proc = 'Queued for Fri 20 Nov 2026'
    target.note = 'Approved by FENDOL Finance. Transfer queued.'
  } else if (nextStatus === 'Paid') {
    const payRef = target.payRef || `TRF-2611-${Math.floor(10000 + Math.random() * 89999)}`
    target.payRef = payRef
    target.proc = 'Fri 20 Nov 2026'
    target.note = `Transfer ref ${payRef}`
  } else if (nextStatus === 'Rejected') {
    target.proc = 'Wed 18 Nov 2026'
    target.note = `Rejected by Finance. ₦${target.amt.toLocaleString('en-US', {
      minimumFractionDigits: 2,
    })} returned to your available balance.`
  } else {
    target.proc = 'Pending review'
    target.note = 'Submitted to FENDOL Finance for review.'
  }

  state.notifications.unshift({
    id: `n-${Date.now()}`,
    category: 'withdrawals',
    title: `Withdrawal ${nextStatus.toLowerCase()} · ${target.ref}`,
    body: target.note,
    when: 'Just now',
    group: 'Today',
    href: nextStatus === 'Paid' ? '/agent/payments' : '/agent/withdrawals',
    icon: nextStatus === 'Paid' ? 'cash' : 'cal',
    iconBg: nextStatus === 'Rejected' ? '#FDECEA' : '#E6F4EC',
    iconFg: nextStatus === 'Rejected' ? '#A1281C' : '#1E6B43',
    defaultUnread: true,
  })
  return target
}

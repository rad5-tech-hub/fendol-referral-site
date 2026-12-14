export type CommissionStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Paid'
  | 'Cancelled'
  | 'Reversed'
  | 'Invalid'
  | 'Under review'

export type WithdrawalStatus = 'Pending' | 'Approved' | 'Rejected' | 'Paid'

export type AnyStatus = CommissionStatus | WithdrawalStatus

export type ChartRangeKey = '7d' | '30d' | '3m' | 'all' | 'custom'

export interface ReferralRecord {
  ref: string
  ch: 'Online' | 'Walk-in'
  day: string
  date: string
  cust: string
  p: number
  rate: number
  base: number
  comm: number
  status: CommissionStatus
  why: string
  recorded: string
  confirmed?: string
  paid?: string
  wdr?: string
  reversed?: string
  cancelled?: string
  invalid?: string
}

export interface WithdrawalRecord {
  ref: string
  amt: number
  req: string
  proc: string
  status: WithdrawalStatus
  note: string
  payRef?: string
  approved?: string
  count?: number
}

export interface ReversalRecord {
  ref: string
  of: string
  day: string
  date: string
  amount: number
  reason: string
}

export interface AgentNotification {
  id: string
  category: 'referrals' | 'earnings' | 'withdrawals' | 'account'
  title: string
  body: string
  when: string
  group: 'Today' | 'This week' | 'Earlier'
  href: string
  icon: 'activity' | 'check' | 'cash' | 'undo' | 'eye' | 'shield' | 'cal'
  iconBg: string
  iconFg: string
  defaultUnread?: boolean
}

export interface AgentProfile {
  agentId: string
  fullname: string
  firstName: string
  initials: string
  email: string
  phoneNumber: string
  referralCode: string
  referralLink: string
  joinedDate: string
  status: 'Active'
}

export const EMPTY_AGENT: AgentProfile = {
  agentId: '',
  fullname: '',
  firstName: '',
  initials: 'FA',
  email: '',
  phoneNumber: '',
  referralCode: '',
  referralLink: '',
  joinedDate: '',
  status: 'Active',
}

export const COMMISSION_LADDER = [
  { p: '1st purchase', rate: 5, r: '5%', w: '100%' },
  { p: '2nd purchase', rate: 4, r: '4%', w: '80%' },
  { p: '3rd purchase', rate: 3, r: '3%', w: '60%' },
  { p: '4th purchase', rate: 2, r: '2%', w: '40%' },
  { p: '5th+ purchase', rate: 1, r: '1%', w: '20%' },
] as const

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function buildEmptyMonthly(): {
  month: string
  paid: number
  conf: number
  pend: number
  rev: number
}[] {
  const now = new Date()
  const rows = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    rows.push({ month: MONTHS[d.getMonth()], paid: 0, conf: 0, pend: 0, rev: 0 })
  }
  return rows
}

export const STATUS_GUIDE: { status: CommissionStatus; description: string }[] = [
  { status: 'Pending', description: 'The purchase is recorded and awaiting delivery (online) or payment verification (walk-in).' },
  { status: 'Under review', description: 'FENDOL is checking attribution — for example, when another agent’s code is used for a customer already linked to you.' },
  { status: 'Confirmed', description: 'Delivery or payment is verified. This commission counts towards your available balance.' },
  { status: 'Paid', description: 'Included in a completed bank transfer to your payout account.' },
  { status: 'Cancelled', description: 'The customer cancelled or was refunded before confirmation. No commission is due.' },
  { status: 'Reversed', description: 'The order was refunded after payout. A separate negative ledger entry offsets your available balance.' },
  { status: 'Invalid', description: 'The order did not qualify under programme rules (for example, a self-referral).' },
]

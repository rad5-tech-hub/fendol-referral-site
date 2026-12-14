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

export const DEFAULT_AGENT: AgentProfile = {
  agentId: 'AGT-000098',
  fullname: 'Chioma Adeyemi',
  firstName: 'Chioma',
  initials: 'CA',
  email: 'chioma.adeyemi@gmail.com',
  phoneNumber: '803 412 7765',
  referralCode: 'FEND-CIA-0098',
  referralLink: 'fendolfish.com/refer/CIA0098',
  joinedDate: 'Wed 3 Jun 2026',
  status: 'Active',
}

export const COMMISSION_LADDER = [
  { p: '1st purchase', rate: 5, r: '5%', w: '100%' },
  { p: '2nd purchase', rate: 4, r: '4%', w: '80%' },
  { p: '3rd purchase', rate: 3, r: '3%', w: '60%' },
  { p: '4th purchase', rate: 2, r: '2%', w: '40%' },
  { p: '5th+ purchase', rate: 1, r: '1%', w: '20%' },
] as const

function makeRef(
  ref: string,
  ch: 'Online' | 'Walk-in',
  day: string,
  date: string,
  cust: string,
  p: number,
  rate: number,
  base: number,
  status: CommissionStatus,
  why: string,
  extra: Partial<ReferralRecord> & { recorded: string }
): ReferralRecord {
  return {
    ref,
    ch,
    day,
    date,
    cust,
    p,
    rate,
    base,
    comm: Math.round(base * rate) / 100,
    status,
    why,
    ...extra,
  }
}

export const SAMPLE_REFERRALS: ReferralRecord[] = [
  makeRef('ORD-2611-04821', 'Online', 'Mon', '16 Nov 2026', 'CUST-•••4821', 2, 4, 46000, 'Pending', 'Awaiting delivery confirmation', { recorded: '16 Nov 2026, 15:42' }),
  makeRef('ORD-2611-04804', 'Walk-in', 'Mon', '16 Nov 2026', 'CUST-•••0937', 1, 5, 38000, 'Pending', 'Awaiting payment verification', { recorded: '16 Nov 2026, 11:20' }),
  makeRef('ORD-2611-04790', 'Walk-in', 'Fri', '13 Nov 2026', 'CUST-•••2210', 3, 3, 75000, 'Confirmed', 'Payment verified on 13 Nov 2026', { recorded: '13 Nov 2026, 10:05', confirmed: '13 Nov 2026' }),
  makeRef('ORD-2611-04776', 'Online', 'Fri', '13 Nov 2026', 'CUST-•••6051', 1, 5, 22800, 'Pending', 'Awaiting delivery confirmation', { recorded: '13 Nov 2026, 19:31' }),
  makeRef('ORD-2611-04702', 'Online', 'Thu', '12 Nov 2026', 'CUST-•••5108', 2, 4, 24000, 'Under review', 'Another agent’s code was used for this customer. FENDOL is reviewing attribution.', { recorded: '12 Nov 2026, 13:14' }),
  makeRef('ORD-2611-04688', 'Online', 'Thu', '12 Nov 2026', 'CUST-•••9263', 4, 2, 61500, 'Confirmed', 'Delivered and verified on 15 Nov 2026', { recorded: '12 Nov 2026, 09:47', confirmed: '15 Nov 2026' }),
  makeRef('ORD-2611-04661', 'Online', 'Wed', '11 Nov 2026', 'CUST-•••7734', 6, 1, 52000, 'Confirmed', 'Delivered and verified on 14 Nov 2026', { recorded: '11 Nov 2026, 16:02', confirmed: '14 Nov 2026' }),
  makeRef('ORD-2611-04640', 'Online', 'Tue', '10 Nov 2026', 'CUST-•••3075', 1, 5, 33000, 'Pending', 'Awaiting delivery confirmation', { recorded: '10 Nov 2026, 12:26' }),
  makeRef('ORD-2611-04610', 'Walk-in', 'Mon', '9 Nov 2026', 'CUST-•••3390', 1, 5, 64000, 'Confirmed', 'Payment verified on 9 Nov 2026', { recorded: '9 Nov 2026, 14:50', confirmed: '9 Nov 2026' }),
  makeRef('ORD-2611-04598', 'Walk-in', 'Mon', '9 Nov 2026', 'CUST-•••2210', 2, 4, 48000, 'Confirmed', 'Payment verified on 9 Nov 2026', { recorded: '9 Nov 2026, 10:12', confirmed: '9 Nov 2026' }),
  makeRef('ORD-2611-04569', 'Online', 'Sat', '7 Nov 2026', 'CUST-•••4410', 1, 5, 62000, 'Pending', 'Awaiting delivery confirmation', { recorded: '7 Nov 2026, 18:03' }),
  makeRef('ORD-2611-04551', 'Walk-in', 'Fri', '6 Nov 2026', 'CUST-•••2846', 1, 5, 45000, 'Confirmed', 'Payment verified on 6 Nov 2026', { recorded: '6 Nov 2026, 11:38', confirmed: '6 Nov 2026' }),
  makeRef('ORD-2611-04533', 'Online', 'Thu', '5 Nov 2026', 'CUST-•••8817', 1, 5, 71000, 'Pending', 'Awaiting delivery confirmation', { recorded: '5 Nov 2026, 08:55' }),
  makeRef('ORD-2611-04512', 'Online', 'Wed', '4 Nov 2026', 'CUST-•••9263', 3, 3, 98500, 'Pending', 'Delivered; in verification', { recorded: '4 Nov 2026, 13:20' }),
  makeRef('ORD-2611-04488', 'Walk-in', 'Tue', '3 Nov 2026', 'CUST-•••6625', 3, 3, 52000, 'Confirmed', 'Payment verified on 3 Nov 2026', { recorded: '3 Nov 2026, 15:09', confirmed: '3 Nov 2026' }),
  makeRef('ORD-2611-04470', 'Online', 'Mon', '2 Nov 2026', 'CUST-•••1529', 1, 5, 86100, 'Pending', 'Delivered; in verification', { recorded: '2 Nov 2026, 10:41' }),
  makeRef('ORD-2610-04455', 'Online', 'Sat', '31 Oct 2026', 'CUST-•••5517', 3, 3, 41000, 'Confirmed', 'Delivered and verified on 5 Nov 2026', { recorded: '31 Oct 2026, 17:22', confirmed: '5 Nov 2026' }),
  makeRef('ORD-2610-04439', 'Walk-in', 'Fri', '30 Oct 2026', 'CUST-•••7290', 1, 5, 56000, 'Confirmed', 'Payment verified on 5 Nov 2026', { recorded: '30 Oct 2026, 12:47', confirmed: '5 Nov 2026' }),
  makeRef('ORD-2610-04431', 'Online', 'Thu', '29 Oct 2026', 'CUST-•••3918', 1, 5, 34000, 'Paid', 'Paid in WDR-2611-0032 on 6 Nov 2026', { recorded: '29 Oct 2026, 09:15', confirmed: '2 Nov 2026', paid: '6 Nov 2026', wdr: 'WDR-2611-0032' }),
  makeRef('ORD-2610-04420', 'Online', 'Wed', '28 Oct 2026', 'CUST-•••9902', 1, 5, 23000, 'Paid', 'Paid in WDR-2611-0032 on 6 Nov 2026', { recorded: '28 Oct 2026, 19:40', confirmed: '2 Nov 2026', paid: '6 Nov 2026', wdr: 'WDR-2611-0032' }),
  makeRef('ORD-2610-04411', 'Walk-in', 'Wed', '28 Oct 2026', 'CUST-•••6625', 2, 4, 77500, 'Paid', 'Paid in WDR-2611-0032 on 6 Nov 2026', { recorded: '28 Oct 2026, 11:02', confirmed: '28 Oct 2026', paid: '6 Nov 2026', wdr: 'WDR-2611-0032' }),
  makeRef('ORD-2610-04402', 'Online', 'Tue', '27 Oct 2026', 'CUST-•••0581', 2, 4, 40500, 'Paid', 'Paid in WDR-2611-0032 on 6 Nov 2026', { recorded: '27 Oct 2026, 14:33', confirmed: '31 Oct 2026', paid: '6 Nov 2026', wdr: 'WDR-2611-0032' }),
  makeRef('ORD-2610-04395', 'Walk-in', 'Tue', '27 Oct 2026', 'CUST-•••7734', 5, 1, 88000, 'Paid', 'Paid in WDR-2611-0032 on 6 Nov 2026', { recorded: '27 Oct 2026, 10:18', confirmed: '27 Oct 2026', paid: '6 Nov 2026', wdr: 'WDR-2611-0032' }),
  makeRef('ORD-2610-04387', 'Online', 'Mon', '26 Oct 2026', 'CUST-•••1186', 1, 5, 28400, 'Reversed', 'Paid on 6 Nov 2026, then the order was refunded on 10 Nov 2026. A −₦1,420.00 reversal was taken from your available balance.', { recorded: '26 Oct 2026, 16:51', confirmed: '30 Oct 2026', paid: '6 Nov 2026', wdr: 'WDR-2611-0032', reversed: '10 Nov 2026' }),
  makeRef('ORD-2610-04352', 'Online', 'Sat', '24 Oct 2026', 'CUST-•••8042', 1, 5, 15600, 'Cancelled', 'The customer cancelled the order before delivery. No commission is due.', { recorded: '24 Oct 2026, 20:05', cancelled: '25 Oct 2026' }),
  makeRef('ORD-2610-04331', 'Walk-in', 'Thu', '22 Oct 2026', 'CUST-•••2210', 1, 5, 36000, 'Paid', 'Paid in WDR-2610-0021 on 23 Oct 2026', { recorded: '22 Oct 2026, 13:30', confirmed: '22 Oct 2026', paid: '23 Oct 2026', wdr: 'WDR-2610-0021' }),
  makeRef('ORD-2610-04290', 'Online', 'Tue', '20 Oct 2026', 'CUST-•••0098', 1, 5, 21000, 'Invalid', 'Self-referral: this purchase was made with your own account details, so it doesn’t qualify.', { recorded: '20 Oct 2026, 08:44', invalid: '21 Oct 2026' }),
]

export const SAMPLE_WITHDRAWALS: WithdrawalRecord[] = [
  { ref: 'WDR-2611-0032', amt: 38450, req: 'Wed 4 Nov 2026', proc: 'Fri 6 Nov 2026', status: 'Paid', note: 'Transfer ref TRF-2611-88231', payRef: 'TRF-2611-88231', approved: 'Thu 5 Nov 2026', count: 21 },
  { ref: 'WDR-2611-0029', amt: 15000, req: 'Mon 2 Nov 2026', proc: 'Tue 3 Nov 2026', status: 'Rejected', note: 'Account name didn’t match bank records. ₦15,000.00 returned to your available balance.' },
  { ref: 'WDR-2610-0021', amt: 31800, req: 'Mon 19 Oct 2026', proc: 'Fri 23 Oct 2026', status: 'Paid', note: 'Transfer ref TRF-2610-71604', payRef: 'TRF-2610-71604', approved: 'Tue 20 Oct 2026', count: 17 },
  { ref: 'WDR-2610-0014', amt: 22000, req: 'Mon 5 Oct 2026', proc: 'Fri 9 Oct 2026', status: 'Paid', note: 'Transfer ref TRF-2610-64012', payRef: 'TRF-2610-64012', approved: 'Tue 6 Oct 2026', count: 13 },
  { ref: 'WDR-2609-0008', amt: 18000, req: 'Mon 21 Sep 2026', proc: 'Fri 25 Sep 2026', status: 'Paid', note: 'Transfer ref TRF-2609-55870', payRef: 'TRF-2609-55870', approved: 'Tue 22 Sep 2026', count: 11 },
  { ref: 'WDR-2609-0003', amt: 10000, req: 'Mon 7 Sep 2026', proc: 'Fri 11 Sep 2026', status: 'Paid', note: 'Transfer ref TRF-2609-50117', payRef: 'TRF-2609-50117', approved: 'Tue 8 Sep 2026', count: 7 },
]

export const EARLIER_RECORDS = {
  confirmed: { count: 13, amount: 27060 },
  paid: { count: 86, amount: 108580 },
}

export const SAMPLE_REVERSALS: ReversalRecord[] = [
  {
    ref: 'REV-2611-0004',
    of: 'ORD-2610-04387',
    day: 'Tue',
    date: '10 Nov 2026',
    amount: 1420,
    reason: 'Order refunded after payout (paid in WDR-2611-0032)',
  },
]

export interface BalanceSummary {
  pending: number
  pendingCount: number
  confirmedGross: number
  confirmedUnpaid: number
  reversal: number
  inFlight: number
  available: number
  withdrawn: number
  paidComm: number
  paidWdr: number
  earned: number
  check: { settled: boolean; identity: boolean }
  trace: {
    pendingRecs: ReferralRecord[]
    confRecs: ReferralRecord[]
    paidRecs: ReferralRecord[]
    earlier: typeof EARLIER_RECORDS
    paidWdrs: WithdrawalRecord[]
  }
}

export function computeBalances(extra?: { amt: number; status: WithdrawalStatus } | null): BalanceSummary {
  const sum = (nums: number[]) => nums.reduce((a, b) => a + b, 0)
  const pendingRecs = SAMPLE_REFERRALS.filter((r) => r.status === 'Pending' || r.status === 'Under review')
  const confRecs = SAMPLE_REFERRALS.filter((r) => r.status === 'Confirmed')
  const paidRecs = SAMPLE_REFERRALS.filter((r) => r.status === 'Paid' || (r.status === 'Reversed' && Boolean(r.paid)))

  const pending = sum(pendingRecs.map((r) => r.comm))
  const confirmedGross = sum(confRecs.map((r) => r.comm)) + EARLIER_RECORDS.confirmed.amount
  const reversal = sum(SAMPLE_REVERSALS.map((x) => x.amount))
  const paidComm = sum(paidRecs.map((r) => r.comm)) + EARLIER_RECORDS.paid.amount
  const paidWdr = sum(SAMPLE_WITHDRAWALS.filter((w) => w.status === 'Paid').map((w) => w.amt))

  const x = extra && extra.amt ? extra : null
  const inFlight = x && (x.status === 'Pending' || x.status === 'Approved') ? x.amt : 0
  const newlyPaid = x && x.status === 'Paid' ? x.amt : 0
  const confirmedUnpaid = confirmedGross - newlyPaid
  const available = confirmedUnpaid - reversal - inFlight
  const withdrawn = paidWdr + newlyPaid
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
      settled: paidComm === paidWdr,
      identity: earned === pending + available + inFlight + withdrawn,
    },
    trace: {
      pendingRecs,
      confRecs,
      paidRecs,
      earlier: EARLIER_RECORDS,
      paidWdrs: SAMPLE_WITHDRAWALS.filter((w) => w.status === 'Paid'),
    },
  }
}

export const MONTHLY_EARNINGS = [
  { month: 'Jun', paid: 14800, conf: 0, pend: 0, rev: 0 },
  { month: 'Jul', paid: 24200, conf: 0, pend: 0, rev: 0 },
  { month: 'Aug', paid: 26600, conf: 0, pend: 0, rev: 0 },
  { month: 'Sep', paid: 29400, conf: 8200, pend: 0, rev: 0 },
  { month: 'Oct', paid: 25250, conf: 18860, pend: 0, rev: 0 },
  { month: 'Nov', paid: 0, conf: 16960, pend: 21400, rev: 1420 },
] as const

export const ACTIVITY_CHART_SERIES = {
  '7d': {
    caption: 'Daily referrals · 11 – 17 Nov 2026',
    labels: ['11 Nov', '12 Nov', '13 Nov', '14 Nov', '15 Nov', '16 Nov', '17 Nov'],
    online: [1, 2, 1, 0, 0, 1, 0],
    walkin: [0, 0, 1, 0, 0, 1, 0],
  },
  '30d': {
    caption: 'Weekly referrals · 19 Oct – 17 Nov 2026',
    labels: ['19 Oct', '26 Oct', '2 Nov', '9 Nov', '16 Nov'],
    online: [3, 4, 5, 4, 2],
    walkin: [2, 3, 2, 3, 1],
  },
  '3m': {
    caption: 'Weekly referrals · 24 Aug – 17 Nov 2026',
    labels: ['24 Aug', '31 Aug', '7 Sep', '14 Sep', '21 Sep', '28 Sep', '5 Oct', '12 Oct', '19 Oct', '26 Oct', '2 Nov', '9 Nov', '16 Nov'],
    online: [4, 5, 4, 6, 5, 7, 6, 5, 6, 7, 8, 6, 4],
    walkin: [2, 2, 3, 2, 3, 3, 2, 4, 3, 4, 3, 4, 2],
  },
  all: {
    caption: 'Monthly referrals · Jun – Nov 2026',
    labels: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'],
    online: [9, 13, 15, 16, 17, 14],
    walkin: [5, 7, 8, 8, 9, 7],
  },
  custom: {
    caption: 'Custom range · 28 Sep – 1 Nov 2026',
    labels: ['28 Sep', '5 Oct', '12 Oct', '19 Oct', '26 Oct'],
    online: [7, 6, 5, 6, 7],
    walkin: [3, 2, 4, 3, 4],
  },
} as const

export const SAMPLE_NOTIFICATIONS: AgentNotification[] = [
  {
    id: 'n1',
    category: 'withdrawals',
    title: 'Withdrawal window is open',
    body: 'You can request a withdrawal until Wed 18 Nov 2026 at 17:00 WAT. Available balance: ₦42,600.00.',
    when: 'Today, 09:00',
    group: 'Today',
    href: '/agent/withdrawals',
    icon: 'cal',
    iconBg: '#E6F4EC',
    iconFg: '#1E6B43',
    defaultUnread: true,
  },
  {
    id: 'n2',
    category: 'referrals',
    title: 'New online referral recorded',
    body: 'ORD-2611-04821 (2nd purchase · 4% rate) is pending delivery confirmation. Expected commission: ₦1,840.00.',
    when: 'Yesterday, 15:42',
    group: 'This week',
    href: '/agent/activity',
    icon: 'activity',
    iconBg: '#FCF6F1',
    iconFg: '#A15A20',
    defaultUnread: true,
  },
  {
    id: 'n3',
    category: 'earnings',
    title: 'Commission confirmed · ₦1,230.00',
    body: 'ORD-2611-04688 was delivered and verified. ₦1,230.00 has been added to your available balance.',
    when: 'Sun 15 Nov 2026',
    group: 'This week',
    href: '/agent/earnings',
    icon: 'check',
    iconBg: '#E8F0FB',
    iconFg: '#1D4E89',
    defaultUnread: true,
  },
  {
    id: 'n4',
    category: 'referrals',
    title: 'Referral under review · ORD-2611-04702',
    body: 'Another agent’s code was used for a customer already linked to you. FENDOL is reviewing attribution.',
    when: 'Thu 12 Nov 2026',
    group: 'Earlier',
    href: '/agent/activity',
    icon: 'eye',
    iconBg: '#F6E8DC',
    iconFg: '#84481A',
  },
  {
    id: 'n5',
    category: 'earnings',
    title: 'Commission reversal recorded · −₦1,420.00',
    body: 'ORD-2610-04387 (paid in WDR-2611-0032) was refunded. Reversal REV-2611-0004 was offset against your available balance.',
    when: 'Tue 10 Nov 2026',
    group: 'Earlier',
    href: '/agent/earnings',
    icon: 'undo',
    iconBg: '#F1EBFA',
    iconFg: '#5B3A9A',
  },
  {
    id: 'n6',
    category: 'withdrawals',
    title: 'Withdrawal paid · ₦38,450.00',
    body: 'WDR-2611-0032 was paid to GTBank ••••••4417. Transfer ref: TRF-2611-88231.',
    when: 'Fri 6 Nov 2026',
    group: 'Earlier',
    href: '/agent/payments',
    icon: 'cash',
    iconBg: '#E6F4EC',
    iconFg: '#1E6B43',
  },
  {
    id: 'n7',
    category: 'account',
    title: 'Payout account verified',
    body: 'Your GTBank account (••••••4417) was verified and is ready for withdrawals.',
    when: 'Tue 3 Nov 2026',
    group: 'Earlier',
    href: '/agent/settings?tab=payout',
    icon: 'shield',
    iconBg: '#E6F4EC',
    iconFg: '#1E6B43',
  },
]

export const STATUS_GUIDE: { status: CommissionStatus; description: string }[] = [
  { status: 'Pending', description: 'The purchase is recorded and awaiting delivery (online) or payment verification (walk-in).' },
  { status: 'Under review', description: 'FENDOL is checking attribution — for example, when another agent’s code is used for a customer already linked to you.' },
  { status: 'Confirmed', description: 'Delivery or payment is verified. This commission counts towards your available balance.' },
  { status: 'Paid', description: 'Included in a completed bank transfer to your payout account.' },
  { status: 'Cancelled', description: 'The customer cancelled or was refunded before confirmation. No commission is due.' },
  { status: 'Reversed', description: 'The order was refunded after payout. A separate negative ledger entry offsets your available balance.' },
  { status: 'Invalid', description: 'The order did not qualify under programme rules (for example, a self-referral).' },
]

import type { NextRequest } from 'next/server'
import {
  COMMISSION_LADDER,
  type CommissionStatus,
  type ReferralRecord,
  type WithdrawalRecord,
} from '@/lib/fendol-data'

const REFERRAL_API_BASE = (
  process.env.REFERRAL_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'https://57l1rs8m-3000.eun1.devtunnels.ms'
).replace(/\/+$/, '')

const REFERRAL_SERVICE_KEY = (process.env.REFERRAL_SERVICE_KEY || '').trim()

export interface RawBackendReferral {
  id: number | string
  agentId?: string
  referralCode?: string
  saleReference?: string
  saleId?: string
  channel?: string
  orderAmount?: number | string
  amountPaid?: number | string
  purchaseNumber?: number
  rate?: number | string
  commissionRate?: number | string
  availableCommission?: number | string
  pendingCommission?: number | string
  commissionAmount?: number | string
  totalCommission?: number | string
  status?: string
  customerName?: string
  customerKey?: string
  customer?: { name?: string; key?: string }
  transactionDate?: string
  createdAt?: string
  confirmedAt?: string | null
  paidAt?: string | null
  payoutReference?: string | null
  cancelledAt?: string | null
  reason?: string | null
  cancelReason?: string | null
}

export interface RawCommissionSetting {
  id: number
  purchaseNumber?: number
  rate: number | string
  isSubsequent?: boolean
}

export interface LiveAgentData {
  source: 'live'
  agentId: string
  referrals: ReferralRecord[]
  withdrawals: WithdrawalRecord[]
  ladder: { p: string; rate: number; r: string; w: string }[]
  balances: {
    earned: number
    available: number
    pending: number
    pendingCount: number
    confirmedGross: number
    confirmedUnpaid: number
    reversal: number
    inFlight: number
    withdrawn: number
    paidCount: number
  }
  monthly: { month: string; paid: number; conf: number; pend: number; rev: number }[]
  performance: {
    totalReferrals: number
    successful: number
    confirmed: number
    paid: number
    pending: number
    online: number
    walkin: number
  }
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function toNumber(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function formatShortDate(iso?: string | null): { day: string; date: string; timestamp: string; monthKey: string; monthLabel: string } {
  const d = iso ? new Date(iso) : new Date()
  const safe = Number.isNaN(d.getTime()) ? new Date() : d
  const day = DAYS[safe.getDay()]
  const monthLabel = MONTHS[safe.getMonth()]
  const date = `${safe.getDate()} ${monthLabel} ${safe.getFullYear()}`
  const hh = String(safe.getHours()).padStart(2, '0')
  const mm = String(safe.getMinutes()).padStart(2, '0')
  return {
    day,
    date,
    timestamp: `${date}, ${hh}:${mm}`,
    monthKey: monthLabel.toLowerCase(),
    monthLabel,
  }
}

function mapStatus(raw?: string): CommissionStatus {
  const s = (raw || 'pending').toLowerCase()
  if (s === 'confirmed') return 'Confirmed'
  if (s === 'paid') return 'Paid'
  if (s === 'cancelled' || s === 'canceled') return 'Cancelled'
  if (s === 'reversed') return 'Reversed'
  if (s === 'invalid') return 'Invalid'
  if (s === 'under_review' || s === 'under review') return 'Under review'
  return 'Pending'
}

function mapChannel(raw?: string): 'Online' | 'Walk-in' {
  const c = (raw || 'online').toLowerCase()
  if (c === 'in_store' || c === 'walk_in' || c === 'walk-in' || c === 'in-store' || c === 'store') {
    return 'Walk-in'
  }
  return 'Online'
}

function maskCustomer(raw: RawBackendReferral): string {
  const name = raw.customerName || raw.customer?.name
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/)
    if (parts.length > 1) return `${parts[0]} ${parts[1][0]}.`
    return parts[0]
  }
  const key = raw.customerKey || raw.customer?.key || String(raw.id)
  return `CUST-•••${key.slice(-4).toUpperCase()}`
}

function ordinal(n: number): string {
  if (n === 1) return '1st'
  if (n === 2) return '2nd'
  if (n === 3) return '3rd'
  return `${n}th`
}

function mapBackendReferral(raw: RawBackendReferral): ReferralRecord {
  const status = mapStatus(raw.status)
  const ch = mapChannel(raw.channel)
  const dt = formatShortDate(raw.transactionDate || raw.createdAt)
  const orderAmount = toNumber(raw.orderAmount)
  const amountPaid = toNumber(raw.amountPaid)
  const rate = toNumber(raw.rate ?? raw.commissionRate)
  const avail = toNumber(raw.availableCommission)
  const pend = toNumber(raw.pendingCommission)
  const explicitTotal = toNumber(raw.commissionAmount ?? raw.totalCommission)
  const comm =
    status === 'Cancelled' || status === 'Invalid'
      ? 0
      : explicitTotal > 0
      ? explicitTotal
      : avail + pend > 0
      ? Math.round((avail + pend) * 100) / 100
      : Math.round(orderAmount * rate) / 100

  let why = 'Recorded from Fendol Referral API'
  if (status === 'Pending') {
    why =
      amountPaid > 0 && amountPaid < orderAmount
        ? `Partial payment received (₦${amountPaid.toLocaleString('en-US')} of ₦${orderAmount.toLocaleString('en-US')}). Commission unlocks on full payment.`
        : 'Awaiting full customer payment confirmation.'
  } else if (status === 'Confirmed') {
    why = 'Customer payment verified. Ready for payout.'
  } else if (status === 'Paid') {
    why = raw.payoutReference
      ? `Paid out via ${raw.payoutReference}`
      : 'Commission paid to your payout account.'
  } else if (status === 'Cancelled') {
    why = raw.reason || raw.cancelReason || 'Cancelled by Fendol admin.'
  }

  return {
    ref: raw.saleReference || `REF-${raw.id}`,
    ch,
    day: dt.day,
    date: dt.date,
    cust: maskCustomer(raw),
    p: Math.max(1, Number(raw.purchaseNumber || 1)),
    rate,
    base: orderAmount,
    comm,
    status,
    why,
    recorded: dt.timestamp,
    confirmed: raw.confirmedAt ? formatShortDate(raw.confirmedAt).date : undefined,
    paid: raw.paidAt ? formatShortDate(raw.paidAt).date : undefined,
    wdr: raw.payoutReference || undefined,
    cancelled: raw.cancelledAt ? formatShortDate(raw.cancelledAt).date : undefined,
  }
}

export function isLiveReferralApiConfigured(): boolean {
  return Boolean(REFERRAL_SERVICE_KEY)
}

export function extractAgentIdFromRequest(request: NextRequest): string | null {
  const fromHeader = request.headers.get('x-agent-id')?.trim()
  if (fromHeader) return fromHeader
  const fromQuery = request.nextUrl.searchParams.get('agentId')?.trim()
  if (fromQuery) return fromQuery
  return null
}

async function internalFetch<T>(path: string): Promise<T | null> {
  if (!REFERRAL_SERVICE_KEY) return null
  try {
    const res = await fetch(`${REFERRAL_API_BASE}${path}`, {
      method: 'GET',
      headers: {
        'X-Service-Key': REFERRAL_SERVICE_KEY,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export async function loadLiveAgentData(request: NextRequest): Promise<LiveAgentData | null> {
  if (!REFERRAL_SERVICE_KEY) return null
  const agentId = extractAgentIdFromRequest(request)
  if (!agentId) return null

  const [refPayload, settingsPayload] = await Promise.all([
    internalFetch<
      | RawBackendReferral[]
      | { referrals?: RawBackendReferral[]; data?: RawBackendReferral[]; items?: RawBackendReferral[] }
    >(`/api/internal/referrals?agentId=${encodeURIComponent(agentId)}&limit=100`),
    internalFetch<
      | RawCommissionSetting[]
      | { settings?: RawCommissionSetting[]; data?: RawCommissionSetting[]; rows?: RawCommissionSetting[] }
    >('/api/internal/commission-settings'),
  ])

  if (!refPayload) return null

  const rawList: RawBackendReferral[] = Array.isArray(refPayload)
    ? refPayload
    : refPayload.referrals ?? refPayload.data ?? refPayload.items ?? []

  const referrals = rawList.map(mapBackendReferral)

  // Map commission ladder from live settings if available
  const rawSettings: RawCommissionSetting[] = !settingsPayload
    ? []
    : Array.isArray(settingsPayload)
    ? settingsPayload
    : settingsPayload.settings ?? settingsPayload.data ?? settingsPayload.rows ?? []

  const maxRate = rawSettings.reduce((m, s) => Math.max(m, toNumber(s.rate)), 0) || 10
  const ladder =
    rawSettings.length > 0
      ? rawSettings.map((s) => {
          const num = Number(s.purchaseNumber ?? s.id)
          const rate = toNumber(s.rate)
          return {
            p: s.isSubsequent ? `${ordinal(num)}+ purchase` : `${ordinal(num)} purchase`,
            rate,
            r: `${rate}%`,
            w: `${Math.max(8, Math.round((rate / maxRate) * 100))}%`,
          }
        })
      : COMMISSION_LADDER.map((row) => ({ ...row }))

  // Derive payout history grouped by payoutReference from paid referrals
  const payoutGroups = new Map<string, { amt: number; count: number; date: string }>()
  for (const r of referrals) {
    if (r.status === 'Paid') {
      const key = r.wdr || `PAYOUT-${r.date}`
      const existing = payoutGroups.get(key)
      if (existing) {
        existing.amt = Math.round((existing.amt + r.comm) * 100) / 100
        existing.count += 1
      } else {
        payoutGroups.set(key, {
          amt: r.comm,
          count: 1,
          date: r.paid || r.date,
        })
      }
    }
  }

  const withdrawals: WithdrawalRecord[] = Array.from(payoutGroups.entries()).map(([ref, g]) => ({
    ref,
    amt: g.amt,
    req: g.date,
    proc: g.date,
    status: 'Paid',
    note: `Transfer ref ${ref}`,
    payRef: ref,
    approved: g.date,
    count: g.count,
  }))

  // Compute exact balances from real referrals
  const pendingRecs = referrals.filter((r) => r.status === 'Pending' || r.status === 'Under review')
  const confRecs = referrals.filter((r) => r.status === 'Confirmed')
  const paidRecs = referrals.filter((r) => r.status === 'Paid')

  const sum = (xs: ReferralRecord[]) =>
    Math.round(xs.reduce((acc, item) => acc + item.comm, 0) * 100) / 100

  const pending = sum(pendingRecs)
  const confirmedGross = sum(confRecs)
  const withdrawn = sum(paidRecs)
  const available = confirmedGross
  const earned = Math.round((pending + available + withdrawn) * 100) / 100

  // Build monthly aggregation (last 6 months)
  const monthMap = new Map<string, { month: string; paid: number; conf: number; pend: number; rev: number }>()
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const label = MONTHS[d.getMonth()]
    monthMap.set(label, { month: label, paid: 0, conf: 0, pend: 0, rev: 0 })
  }
  for (const r of referrals) {
    const parts = r.date.split(' ')
    const label = parts[1]
    const bucket = monthMap.get(label)
    if (!bucket) continue
    if (r.status === 'Paid') bucket.paid += r.comm
    else if (r.status === 'Confirmed') bucket.conf += r.comm
    else if (r.status === 'Pending' || r.status === 'Under review') bucket.pend += r.comm
    else if (r.status === 'Reversed') bucket.rev += r.comm
  }

  const online = referrals.filter((r) => r.ch === 'Online').length
  const walkin = referrals.filter((r) => r.ch === 'Walk-in').length

  return {
    source: 'live',
    agentId,
    referrals,
    withdrawals,
    ladder,
    balances: {
      earned,
      available,
      pending,
      pendingCount: pendingRecs.length,
      confirmedGross,
      confirmedUnpaid: confirmedGross,
      reversal: 0,
      inFlight: 0,
      withdrawn,
      paidCount: withdrawals.length,
    },
    monthly: Array.from(monthMap.values()),
    performance: {
      totalReferrals: referrals.length,
      successful: confRecs.length + paidRecs.length,
      confirmed: confRecs.length,
      paid: paidRecs.length,
      pending: pendingRecs.length,
      online,
      walkin,
    },
  }
}

export function buildLiveChartSeries(
  referrals: ReferralRecord[],
  range: '7d' | '30d' | '3m' | 'all' | 'custom'
) {
  const now = new Date()
  const labels: string[] = []
  const online: number[] = []
  const walkin: number[] = []

  if (range === '7d') {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
      const label = `${d.getDate()} ${MONTHS[d.getMonth()]}`
      labels.push(label)
      const matching = referrals.filter((r) => r.date.startsWith(label))
      online.push(matching.filter((r) => r.ch === 'Online').length)
      walkin.push(matching.filter((r) => r.ch === 'Walk-in').length)
    }
    return { caption: 'Daily referrals · Last 7 days', labels, online, walkin }
  }

  const monthsBack = range === '30d' ? 2 : range === '3m' ? 3 : 6
  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const label = MONTHS[d.getMonth()]
    labels.push(label)
    const matching = referrals.filter((r) => r.date.includes(` ${label} `))
    online.push(matching.filter((r) => r.ch === 'Online').length)
    walkin.push(matching.filter((r) => r.ch === 'Walk-in').length)
  }
  return {
    caption: `Monthly referrals · Last ${monthsBack} months`,
    labels,
    online,
    walkin,
  }
}

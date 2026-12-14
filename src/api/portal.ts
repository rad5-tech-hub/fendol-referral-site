import type {
  AgentNotification,
  AgentProfile,
  CommissionStatus,
  ReferralRecord,
  ReversalRecord,
  WithdrawalRecord,
  WithdrawalStatus,
} from '@/lib/fendol-data'
import type {
  AccountHistoryEntry,
  DeviceSessionRecord,
  NotificationPrefs,
  PayoutAccountRecord,
  SecurityEventRecord,
} from '@/lib/server/store'
import { ApiError, getStoredAuthSession } from './client'

async function portalFetch<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response
  const session = getStoredAuthSession()
  const agentHeaders: Record<string, string> = {}
  if (session?.agent?.agentId) {
    agentHeaders['x-agent-id'] = session.agent.agentId
  }
  if (session?.agent?.referralCode) {
    agentHeaders['x-agent-code'] = session.agent.referralCode
  }
  if (session?.accessToken) {
    agentHeaders.Authorization = `Bearer ${session.accessToken}`
  }

  try {
    res = await fetch(url, {
      ...init,
      headers: {
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...agentHeaders,
        ...(init?.headers ?? {}),
      },
      cache: 'no-store',
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new ApiError(0, 'Unable to reach the FENDOL API.', 'NETWORK_ERROR')
  }

  if (!res.ok) {
    const payload = (await res.json().catch(() => null)) as { error?: string; code?: string } | null
    throw new ApiError(
      res.status,
      payload?.error || res.statusText || 'Request failed',
      payload?.code || 'UNKNOWN_ERROR'
    )
  }

  return (await res.json()) as T
}

// ------------------------------------------------------------------ Overview

export interface OverviewResponse {
  agent: AgentProfile
  windowMode: 'open' | 'closed'
  unreadCount: number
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
  chart: {
    range: '7d' | '30d' | '3m' | 'all' | 'custom'
    series: {
      caption: string
      labels: string[]
      online: number[]
      walkin: number[]
    }
  }
  performance: {
    totalReferrals: number
    successful: number
    confirmed: number
    paid: number
    pending: number
    online: number
    walkin: number
  }
  recentReferrals: ReferralRecord[]
}

export function getAgentOverview(
  range: '7d' | '30d' | '3m' | 'all' | 'custom' = '3m',
  signal?: AbortSignal
): Promise<OverviewResponse> {
  return portalFetch<OverviewResponse>(`/api/agent/overview?range=${encodeURIComponent(range)}`, {
    signal,
  })
}

// ------------------------------------------------------------------ Referrals

export interface ReferralsResponse {
  items: ReferralRecord[]
  total: number
  page: number
  pageSize: number
  pageCount: number
  counts: { all: number; online: number; walkin: number }
}

export function getAgentReferrals(
  params: {
    tab?: 'all' | 'online' | 'walkin'
    q?: string
    date?: string
    status?: string
    page?: number
    pageSize?: number
  },
  signal?: AbortSignal
): Promise<ReferralsResponse> {
  const qs = new URLSearchParams()
  if (params.tab) qs.set('tab', params.tab)
  if (params.q) qs.set('q', params.q)
  if (params.date) qs.set('date', params.date)
  if (params.status) qs.set('status', params.status)
  if (params.page) qs.set('page', String(params.page))
  if (params.pageSize) qs.set('pageSize', String(params.pageSize))
  return portalFetch<ReferralsResponse>(`/api/agent/referrals?${qs.toString()}`, { signal })
}

// ------------------------------------------------------------------ Earnings

export interface EarningsLedgerRow {
  ref: string
  sub: string
  date: string
  ch: string
  baseF: string
  pS: string
  rateF: string
  amt: string
  amtNum: number
  status: CommissionStatus
  month: string
  isReversal: boolean
}

export interface EarningsResponse {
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
    balanced: boolean
  }
  trace: {
    pendingRecs: ReferralRecord[]
    confRecs: ReferralRecord[]
    earlierConfirmed: { count: number; amount: number }
    reversals: ReversalRecord[]
    paidWdrs: WithdrawalRecord[]
    paidCommissionCount: number
  }
  monthly: { month: string; paid: number; conf: number; pend: number; rev: number }[]
  ladder: { p: string; rate: number; r: string; w: string }[]
  ledger: {
    items: EarningsLedgerRow[]
    total: number
    page: number
    pageSize: number
    pageCount: number
  }
}

export function getAgentEarnings(
  params: { q?: string; date?: string; status?: string; page?: number },
  signal?: AbortSignal
): Promise<EarningsResponse> {
  const qs = new URLSearchParams()
  if (params.q) qs.set('q', params.q)
  if (params.date) qs.set('date', params.date)
  if (params.status) qs.set('status', params.status)
  if (params.page) qs.set('page', String(params.page))
  return portalFetch<EarningsResponse>(`/api/agent/earnings?${qs.toString()}`, { signal })
}

// ------------------------------------------------------------------ Withdrawals

export interface WithdrawalsResponse {
  windowMode: 'open' | 'closed'
  payoutAccount: PayoutAccountRecord
  limits: { min: number; max: number; fee: number }
  balances: {
    available: number
    pending: number
    confirmedUnpaid: number
    reversal: number
    inFlight: number
    withdrawn: number
  }
  activeRequest: WithdrawalRecord | null
  history: WithdrawalRecord[]
}

export function getAgentWithdrawals(signal?: AbortSignal): Promise<WithdrawalsResponse> {
  return portalFetch<WithdrawalsResponse>('/api/agent/withdrawals', { signal })
}

export function submitWithdrawalRequest(amount: number): Promise<{
  message: string
  request: WithdrawalRecord
  balances: WithdrawalsResponse['balances']
  history: WithdrawalRecord[]
}> {
  return portalFetch('/api/agent/withdrawals', {
    method: 'POST',
    body: JSON.stringify({ amount }),
  })
}

export function setWithdrawalWindowMode(
  windowMode: 'open' | 'closed'
): Promise<{ windowMode: 'open' | 'closed' }> {
  return portalFetch('/api/agent/withdrawals', {
    method: 'PATCH',
    body: JSON.stringify({ windowMode }),
  })
}

export function updateWithdrawalStatus(
  ref: string,
  status: WithdrawalStatus
): Promise<{
  message: string
  request: WithdrawalRecord
  balances: WithdrawalsResponse['balances']
  history: WithdrawalRecord[]
}> {
  return portalFetch(`/api/agent/withdrawals/${encodeURIComponent(ref)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

// ------------------------------------------------------------------ Payments

export interface PaymentsResponse {
  payoutAccount: PayoutAccountRecord
  summary: {
    paidTotal: number
    paidCount: number
    latestPaidAmount: number
    latestPaidNote: string
    rejectedCount: number
    rejectedTotal: number
  }
  items: WithdrawalRecord[]
  commissionsByWithdrawal: Record<string, ReferralRecord[]>
}

export function getAgentPayments(
  status: 'all' | 'Paid' | 'Rejected' = 'all',
  signal?: AbortSignal
): Promise<PaymentsResponse> {
  return portalFetch<PaymentsResponse>(`/api/agent/payments?status=${encodeURIComponent(status)}`, {
    signal,
  })
}

// ------------------------------------------------------------------ Notifications

export interface NotificationsResponse {
  items: (AgentNotification & { unread: boolean })[]
  unreadCount: number
  readIds: string[]
}

export function getAgentNotifications(
  tab: string = 'all',
  signal?: AbortSignal
): Promise<NotificationsResponse> {
  return portalFetch<NotificationsResponse>(
    `/api/agent/notifications?tab=${encodeURIComponent(tab)}`,
    { signal }
  )
}

export function markNotificationsReadApi(
  payload: { markAll?: boolean; id?: string }
): Promise<{ unreadCount: number; readIds: string[] }> {
  return portalFetch('/api/agent/notifications', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

// ------------------------------------------------------------------ Settings

export interface SettingsResponse {
  agent: AgentProfile
  payoutAccount: PayoutAccountRecord
  acctHistory: AccountHistoryEntry[]
  phoneVerified: boolean
  sessions: DeviceSessionRecord[]
  secLog: SecurityEventRecord[]
  prefs: NotificationPrefs
}

export function getAgentSettings(signal?: AbortSignal): Promise<SettingsResponse> {
  return portalFetch<SettingsResponse>('/api/agent/settings', { signal })
}

export function patchAgentSettings(payload: Record<string, unknown>): Promise<SettingsResponse> {
  return portalFetch<SettingsResponse>('/api/agent/settings', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

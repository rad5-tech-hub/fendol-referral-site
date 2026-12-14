'use client'

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { getBankDetails } from '@/api/account'
import { clearAuthSession, getStoredAuthSession, subscribeAuthSession } from '@/api/client'
import { getAgentNotifications, getAgentSettings, markNotificationsReadApi } from '@/api/portal'
import { EMPTY_AGENT, type AgentProfile } from '@/lib/fendol-data'

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastMessage {
  title: string
  body?: string
  kind?: 'ok' | 'err' | 'info'
  action?: ToastAction
}

export interface PayoutAccountState {
  bankName: string
  accountName: string
  accountNumberMasked: string
  status: 'Verified' | 'Pending verification'
}

interface AgentSessionContextValue {
  agent: AgentProfile
  isAuthenticated: boolean
  authReady: boolean
  isNewAgentView: boolean
  setIsNewAgentView: (value: boolean) => void
  updateAgentProfile: (partial: Partial<AgentProfile>) => void
  payoutAccount: PayoutAccountState
  setPayoutAccount: React.Dispatch<React.SetStateAction<PayoutAccountState>>
  readNotificationIds: string[]
  unreadCount: number
  refreshUnreadCount: () => Promise<void>
  markNotificationRead: (id: string) => Promise<void>
  markAllNotificationsRead: () => Promise<void>
  toast: ToastMessage | null
  flash: (title: string, body?: string, kind?: 'ok' | 'err' | 'info', action?: ToastAction) => void
  dismissToast: () => void
  signOut: () => void
}

const AgentSessionContext = createContext<AgentSessionContextValue | null>(null)

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'FA'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function AgentSessionProvider({ children }: { children: React.ReactNode }) {
  const [agent, setAgent] = useState<AgentProfile>(EMPTY_AGENT)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false)
  const [authReady, setAuthReady] = useState<boolean>(false)
  const [isNewAgentView, setIsNewAgentView] = useState<boolean>(false)
  const [payoutAccount, setPayoutAccount] = useState<PayoutAccountState>({
    bankName: '',
    accountName: '',
    accountNumberMasked: '',
    status: 'Pending verification',
  })
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([])
  const [serverUnreadCount, setServerUnreadCount] = useState<number>(0)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const dismissToast = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setToast(null)
  }, [])

  const flash = useCallback(
    (title: string, body?: string, kind: 'ok' | 'err' | 'info' = 'ok', action?: ToastAction) => {
      setToast({ title, body, kind, action })
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setToast(null), action ? 7000 : 4000)
    },
    []
  )

  const refreshUnreadCount = useCallback(async () => {
    try {
      const res = await getAgentNotifications('all')
      setServerUnreadCount(res.unreadCount)
      setReadNotificationIds(res.readIds)
    } catch {
      // Keep last known count on transient network error
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    const hydrateAuth = async () => {
      const stored = getStoredAuthSession()
      const hasCookie =
        typeof document !== 'undefined' &&
        document.cookie.split(';').some((c) => c.trim().startsWith('fendol_session='))

      if (!stored && !hasCookie) {
        setIsAuthenticated(false)
        setAuthReady(true)
        return
      }

      setIsAuthenticated(true)

      if (stored?.agent) {
        const a = stored.agent
        const storefrontBase = (
          process.env.NEXT_PUBLIC_STOREFRONT_URL || ''
        ).replace(/\/+$/, '')
        const rawLink = a.referralLink || ''
        const resolvedLink =
          a.referralCode &&
          (storefrontBase || /localhost:5173/i.test(rawLink) || !rawLink)
            ? `${(storefrontBase || 'https://fendolfish.com').replace(/^https?:\/\//i, '')}/ref/${a.referralCode}`
            : rawLink.replace(/^https?:\/\//i, '')
        setAgent((prev) => ({
          ...prev,
          agentId: a.agentId || prev.agentId,
          fullname: a.fullname || prev.fullname,
          firstName: (a.fullname || prev.fullname).split(/\s+/)[0],
          initials: initialsFromName(a.fullname || prev.fullname),
          email: a.email || prev.email,
          phoneNumber: a.phoneNumber || prev.phoneNumber,
          referralCode: a.referralCode || prev.referralCode,
          referralLink: resolvedLink || prev.referralLink,
        }))
      }

      try {
        const [settingsRes, notifRes] = await Promise.all([
          getAgentSettings(controller.signal),
          getAgentNotifications('all', controller.signal),
        ])
        if (!stored?.agent) {
          setAgent(settingsRes.agent)
        }
        setPayoutAccount(settingsRes.payoutAccount)
        setServerUnreadCount(notifRes.unreadCount)
        setReadNotificationIds(notifRes.readIds)
      } catch {
        // Ignore abort / offline error
      }

      if (stored?.accessToken) {
        try {
          const bankRes = await getBankDetails(controller.signal)
          if (bankRes.bankDetails.bankName && bankRes.bankDetails.accountNumber) {
            setPayoutAccount({
              bankName: bankRes.bankDetails.bankName,
              accountName: bankRes.bankDetails.accountName || stored.agent?.fullname || '',
              accountNumberMasked: `••••••${bankRes.bankDetails.accountNumber.slice(-4)}`,
              status: 'Verified',
            })
          }
        } catch {
          // External bank details optional if backend is unreachable
        }
      }

      setAuthReady(true)
    }

    void hydrateAuth()
    const unsub = subscribeAuthSession(() => {
      void hydrateAuth()
    })

    return () => {
      controller.abort()
      unsub()
    }
  }, [])

  const updateAgentProfile = useCallback((partial: Partial<AgentProfile>) => {
    setAgent((prev) => {
      const nextName = partial.fullname ?? prev.fullname
      return {
        ...prev,
        ...partial,
        firstName: nextName.split(/\s+/)[0] || prev.firstName,
        initials: initialsFromName(nextName),
      }
    })
  }, [])

  const markNotificationRead = useCallback(async (id: string) => {
    setReadNotificationIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
    try {
      const res = await markNotificationsReadApi({ id })
      setServerUnreadCount(res.unreadCount)
      setReadNotificationIds(res.readIds)
    } catch {
      // Optimistic state already updated
    }
  }, [])

  const markAllNotificationsRead = useCallback(async () => {
    try {
      const res = await markNotificationsReadApi({ markAll: true })
      setServerUnreadCount(res.unreadCount)
      setReadNotificationIds(res.readIds)
      flash('All notifications marked as read')
    } catch {
      flash('Could not update notifications', undefined, 'err')
    }
  }, [flash])

  const unreadCount = serverUnreadCount

  const signOut = useCallback(() => {
    clearAuthSession()
    setIsAuthenticated(false)
    flash('Signed out', 'You have been logged out of your agent account.', 'info')
  }, [flash])

  const value = useMemo<AgentSessionContextValue>(
    () => ({
      agent,
      isAuthenticated,
      authReady,
      isNewAgentView,
      setIsNewAgentView,
      updateAgentProfile,
      payoutAccount,
      setPayoutAccount,
      readNotificationIds,
      unreadCount,
      refreshUnreadCount,
      markNotificationRead,
      markAllNotificationsRead,
      toast,
      flash,
      dismissToast,
      signOut,
    }),
    [
      agent,
      isAuthenticated,
      authReady,
      isNewAgentView,
      updateAgentProfile,
      payoutAccount,
      readNotificationIds,
      unreadCount,
      refreshUnreadCount,
      markNotificationRead,
      markAllNotificationsRead,
      toast,
      flash,
      dismissToast,
      signOut,
    ]
  )

  return <AgentSessionContext.Provider value={value}>{children}</AgentSessionContext.Provider>
}

export function useAgentSession() {
  const ctx = useContext(AgentSessionContext)
  if (!ctx) {
    throw new Error('useAgentSession must be used within AgentSessionProvider')
  }
  return ctx
}

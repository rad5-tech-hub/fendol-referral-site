'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  Banknote,
  Calendar,
  Check,
  Eye,
  Shield,
  Undo2,
} from 'lucide-react'
import { getAgentNotifications, type NotificationsResponse } from '@/api/portal'
import { useAgentSession } from '@/context/AgentSessionContext'
import type { AgentNotification } from '@/lib/fendol-data'

type NotifTab = 'all' | 'unread' | 'referrals' | 'earnings' | 'withdrawals'

const ICON_MAP: Record<AgentNotification['icon'], React.ComponentType<{ className?: string }>> = {
  activity: Activity,
  check: Check,
  cash: Banknote,
  undo: Undo2,
  eye: Eye,
  shield: Shield,
  cal: Calendar,
}

export default function AgentNotificationsPage() {
  const { unreadCount, markNotificationRead, markAllNotificationsRead } = useAgentSession()
  const [tab, setTab] = useState<NotifTab>('all')
  const [data, setData] = useState<NotificationsResponse | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getAgentNotifications(tab, controller.signal)
      .then((res) => setData(res))
      .catch(() => {})
    return () => controller.abort()
  }, [tab, unreadCount])

  const groups = useMemo(() => {
    const items = data?.items ?? []
    const order: AgentNotification['group'][] = ['Today', 'This week', 'Earlier']
    return order
      .map((name) => ({
        name,
        items: items.filter((n) => n.group === name),
      }))
      .filter((g) => g.items.length > 0)
  }, [data])

  return (
    <>
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[28px] leading-9 font-bold tracking-[-0.01em]">Notifications</h1>
          <p className="m-0 text-[15px] text-[#5C5C5C]">
            Updates about your referrals, earnings, withdrawals and account.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={unreadCount === 0}
            onClick={() => void markAllNotificationsRead()}
            className="h-11 px-4 rounded-[10px] border border-[#D2D5DA] bg-white hover:bg-[#F8F9FA] disabled:opacity-45 text-[14px] font-bold cursor-pointer"
          >
            Mark all as read
          </button>
          <Link
            href="/agent/settings?tab=notif"
            className="h-11 px-4 rounded-[10px] border border-[#D2D5DA] bg-white hover:bg-[#F8F9FA] text-[14px] font-bold inline-flex items-center text-[#1F1F1F]"
          >
            Preferences
          </Link>
        </div>
      </div>

      <section className="bg-white border border-[#E5E7EB] rounded-[16px] overflow-hidden">
        <div
          role="tablist"
          aria-label="Notification type"
          className="flex gap-1 px-4 border-b border-[#E5E7EB] overflow-x-auto"
        >
          {(
            [
              { k: 'all', label: 'All' },
              { k: 'unread', label: 'Unread', count: unreadCount },
              { k: 'referrals', label: 'Referrals' },
              { k: 'earnings', label: 'Earnings' },
              { k: 'withdrawals', label: 'Withdrawals' },
            ] as const
          ).map((t) => {
            const on = tab === t.k
            return (
              <button
                key={t.k}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(t.k)}
                className={`h-12 px-3.5 border-0 border-b-2 bg-transparent cursor-pointer inline-flex items-center gap-2 text-[14px] whitespace-nowrap ${
                  on
                    ? 'border-[#512728] text-[#512728] font-bold'
                    : 'border-transparent text-[#5C5C5C] font-semibold'
                }`}
              >
                {t.label}
                {'count' in t && t.count > 0 ? (
                  <span className="text-[11px] font-extrabold bg-[#D96822] text-[#1F1F1F] px-[7px] py-px rounded-full">
                    {t.count}
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>

        {groups.length > 0 ? (
          groups.map((g) => (
            <div key={g.name}>
              <div className="px-5 py-3 text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C] bg-[#F8F9FA] border-b border-[#F0F1F3]">
                {g.name}
              </div>
              {g.items.map((n) => {
                const Icon = ICON_MAP[n.icon]
                return (
                  <Link
                    key={n.id}
                    href={n.href}
                    onClick={() => void markNotificationRead(n.id)}
                    className={`flex gap-3.5 px-5 py-4 border-b border-[#F0F1F3] last:border-b-0 text-[#1F1F1F] transition-colors ${
                      n.unread ? 'bg-[#FFFBF7] hover:bg-[#FCF6F1]' : 'bg-white hover:bg-[#F8F9FA]'
                    }`}
                  >
                    <span
                      className="shrink-0 w-10 h-10 rounded-[12px] flex items-center justify-center"
                      style={{ backgroundColor: n.iconBg, color: n.iconFg }}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="flex-1 flex flex-col gap-0.5 min-w-0">
                      <span className={`text-[15px] ${n.unread ? 'font-bold' : 'font-semibold'}`}>
                        {n.title}
                      </span>
                      <span className="text-[14px] leading-[1.5] text-[#3A3A3A]">{n.body}</span>
                      <span className="text-[12px] text-[#5C5C5C]">{n.when}</span>
                    </div>
                    {n.unread ? (
                      <span
                        aria-label="Unread"
                        className="shrink-0 w-2.5 h-2.5 rounded-full bg-[#D96822] mt-1.5"
                      />
                    ) : null}
                  </Link>
                )
              })}
            </div>
          ))
        ) : (
          <div className="px-5 py-12 text-center flex flex-col items-center gap-2">
            <b className="text-[16px]">No notifications here</b>
            <span className="text-[14px] text-[#5C5C5C]">You’re all caught up.</span>
          </div>
        )}
      </section>
    </>
  )
}

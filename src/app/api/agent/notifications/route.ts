import { NextRequest, NextResponse } from 'next/server'
import { getUnreadCount, readPortalState, writePortalState } from '@/lib/server/store'

export async function GET(request: NextRequest) {
  const state = readPortalState()
  const tab = request.nextUrl.searchParams.get('tab') || 'all'

  const items = state.notifications
    .map((n) => ({
      ...n,
      unread: Boolean(n.defaultUnread) && !state.readNotificationIds.includes(n.id),
    }))
    .filter((n) => {
      if (tab === 'all') return true
      if (tab === 'unread') return n.unread
      return n.category === tab
    })

  return NextResponse.json({
    items,
    unreadCount: getUnreadCount(state),
    readIds: state.readNotificationIds,
  })
}

export async function PATCH(request: NextRequest) {
  const state = readPortalState()
  const body = (await request.json().catch(() => ({}))) as {
    markAll?: boolean
    id?: string
  }

  if (body.markAll) {
    state.readNotificationIds = state.notifications.map((n) => n.id)
  } else if (body.id) {
    if (!state.readNotificationIds.includes(body.id)) {
      state.readNotificationIds.push(body.id)
    }
  }

  writePortalState(state)

  return NextResponse.json({
    unreadCount: getUnreadCount(state),
    readIds: state.readNotificationIds,
  })
}

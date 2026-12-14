'use client'

import React from 'react'
import {
  Ban,
  Banknote,
  Check,
  Clock,
  Eye,
  MinusCircle,
  Undo2,
  X,
} from 'lucide-react'
import type { AnyStatus } from '@/lib/fendol-data'

const STATUS_STYLES: Record<
  AnyStatus,
  { bg: string; fg: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  Pending: { bg: '#FFF6E0', fg: '#7A4B00', Icon: Clock },
  Confirmed: { bg: '#E8F0FB', fg: '#1D4E89', Icon: Check },
  Paid: { bg: '#E6F4EC', fg: '#1E6B43', Icon: Banknote },
  Cancelled: { bg: '#EEF0F3', fg: '#3F4752', Icon: MinusCircle },
  Reversed: { bg: '#F1EBFA', fg: '#5B3A9A', Icon: Undo2 },
  Invalid: { bg: '#FDECEA', fg: '#A1281C', Icon: Ban },
  'Under review': { bg: '#F6E8DC', fg: '#84481A', Icon: Eye },
  Approved: { bg: '#E8F0FB', fg: '#1D4E89', Icon: Check },
  Rejected: { bg: '#FDECEA', fg: '#A1281C', Icon: X },
}

export function StatusBadge({ status }: { status: AnyStatus }) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.Pending
  const Icon = style.Icon
  return (
    <span
      className="inline-flex items-center gap-1.5 h-[26px] px-2.5 pl-2 rounded-[6px] text-[13px] font-bold whitespace-nowrap"
      style={{ backgroundColor: style.bg, color: style.fg }}
    >
      <Icon className="w-3.5 h-3.5 shrink-0 stroke-[2.4]" aria-hidden="true" />
      {status}
    </span>
  )
}

export function getStatusSoftBg(status: AnyStatus): string {
  return (STATUS_STYLES[status] ?? STATUS_STYLES.Pending).bg
}

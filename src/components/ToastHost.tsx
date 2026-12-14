'use client'

import React from 'react'
import { AlertCircle, Check, Info } from 'lucide-react'
import { useAgentSession } from '@/context/AgentSessionContext'

export function ToastHost() {
  const { toast } = useAgentSession()
  if (!toast) return null

  const kind = toast.kind ?? 'ok'
  const bg = kind === 'err' ? '#B42318' : kind === 'info' ? '#1D4E89' : '#1E6B43'
  const Icon = kind === 'err' ? AlertCircle : kind === 'info' ? Info : Check

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-20 md:right-8 md:bottom-8 z-50 flex items-start gap-3 max-w-[420px] bg-[#1F1F1F] text-white rounded-[12px] px-4 py-3.5 shadow-[0_24px_48px_-12px_rgba(16,24,40,0.3)] animate-fds-up"
    >
      <span
        className="shrink-0 w-[22px] h-[22px] rounded-full flex items-center justify-center"
        style={{ backgroundColor: bg }}
      >
        <Icon className="w-3 h-3 text-white stroke-[3]" aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-0.5">
        <span className="text-[14px] font-bold">{toast.title}</span>
        {toast.body ? (
          <span className="text-[13px] text-[#D2D5DA] leading-[1.45]">{toast.body}</span>
        ) : null}
      </div>
    </div>
  )
}

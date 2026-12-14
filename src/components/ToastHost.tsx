'use client'

import React from 'react'
import { AlertCircle, Check, Info, X } from 'lucide-react'
import { useAgentSession } from '@/context/AgentSessionContext'

export function ToastHost() {
  const { toast, dismissToast } = useAgentSession()
  if (!toast) return null

  const kind = toast.kind ?? 'ok'
  const bg = kind === 'err' ? '#B42318' : kind === 'info' ? '#A15A20' : '#1E6B43'
  const Icon = kind === 'err' ? AlertCircle : kind === 'info' ? Info : Check

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 right-4 md:top-6 md:right-6 z-50 flex items-start gap-3 max-w-[420px] w-[calc(100vw-2rem)] sm:w-auto bg-[#1F1F1F] text-white rounded-[12px] px-4 py-3.5 shadow-[0_24px_48px_-12px_rgba(16,24,40,0.3)] animate-fds-up"
    >
      <span
        className="shrink-0 w-[22px] h-[22px] mt-0.5 rounded-full flex items-center justify-center"
        style={{ backgroundColor: bg }}
      >
        <Icon className="w-3 h-3 text-white stroke-[3]" aria-hidden="true" />
      </span>
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <span className="text-[14px] font-bold leading-[1.35]">{toast.title}</span>
        {toast.body ? (
          <span className="text-[13px] text-[#D2D5DA] leading-[1.45]">{toast.body}</span>
        ) : null}
        {toast.action ? (
          <button
            type="button"
            onClick={() => {
              const fn = toast.action?.onClick
              dismissToast()
              fn?.()
            }}
            className="self-start mt-1 border-0 bg-transparent p-0 text-[13px] font-bold text-[#EDCFB6] hover:text-white underline cursor-pointer"
          >
            {toast.action.label}
          </button>
        ) : null}
      </div>
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss notification"
        className="shrink-0 -mr-1 -mt-0.5 w-6 h-6 rounded-[6px] border-0 bg-transparent text-[#9CA3AF] hover:text-white inline-flex items-center justify-center cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}

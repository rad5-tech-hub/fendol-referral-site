'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Activity,
  Banknote,
  Bell,
  ChevronDown,
  ChevronRight,
  Copy,
  History,
  Home,
  Link2,
  LogOut,
  Menu,
  MessageCircle,
  Share2,
  SlidersHorizontal,
  Wallet,
  X,
} from 'lucide-react'
import { useAgentSession } from '@/context/AgentSessionContext'
import { ToastHost } from './ToastHost'

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview', href: '/agent', Icon: Home },
  { key: 'link', label: 'My Referral Link', href: '/agent/link', Icon: Link2 },
  { key: 'activity', label: 'Referral Activity', href: '/agent/activity', Icon: Activity },
  { key: 'earnings', label: 'Earnings', href: '/agent/earnings', Icon: Wallet },
  { key: 'withdrawals', label: 'Withdrawals', href: '/agent/withdrawals', Icon: Banknote, badge: 'Open' },
  { key: 'payments', label: 'Payment History', href: '/agent/payments', Icon: History },
  { key: 'settings', label: 'Settings', href: '/agent/settings', Icon: SlidersHorizontal },
] as const

export function AgentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { agent, isAuthenticated, authReady, unreadCount, signOut, flash } = useAgentSession()

  const [menuOpen, setMenuOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (authReady && !isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`)
    }
  }, [authReady, isAuthenticated, pathname, router])

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const isActive = (href: string) => {
    if (href === '/agent') return pathname === '/agent'
    return pathname.startsWith(href)
  }

  const isMoreActive =
    pathname.startsWith('/agent/withdrawals') ||
    pathname.startsWith('/agent/payments') ||
    pathname.startsWith('/agent/settings') ||
    pathname.startsWith('/agent/notifications')

  const handleCopy = (val: string, label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(val).catch(() => {})
    }
    flash(`${label} copied`, `${val} is on your clipboard.`)
  }

  if (!authReady || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <img src="/fendol-logo.png" alt="Fendol Fish" className="h-9 w-auto opacity-85" />
          <span className="text-[14px] font-semibold text-[#5C5C5C]">
            Checking your session…
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1F1F1F] flex relative overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-[248px] shrink-0 bg-white border-r border-[#E5E7EB] px-3.5 py-5 flex-col gap-6 sticky top-0 h-screen overflow-y-auto">
        <Link href="/agent" className="inline-flex px-2 self-start">
          <img
            src="/fendol-logo.png"
            alt="Fendol Fish — agent overview"
            className="h-[34px] w-auto"
          />
        </Link>

        <nav aria-label="Agent" className="flex flex-col gap-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.Icon
            const active = isActive(item.href)
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`h-[44px] flex items-center gap-3 px-3 rounded-[10px] text-[14px] transition-colors ${
                  active
                    ? 'bg-[#F6E8DC] text-[#512728] font-bold'
                    : 'bg-transparent text-[#3A3A3A] font-semibold hover:bg-[#F8F9FA]'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0 stroke-[1.75]" aria-hidden="true" />
                <span className="flex-1 truncate">{item.label}</span>
                {'badge' in item && item.badge ? (
                  <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#E6F4EC] text-[#1E6B43]">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            )
          })}
        </nav>

        <div className="mt-auto bg-[#FCF6F1] border border-dashed border-[#E0AE86] rounded-[14px] p-3.5 flex flex-col gap-2">
          <span className="text-[11px] font-bold tracking-[0.08em] uppercase text-[#84481A]">
            Your referral code
          </span>
          <span className="font-mono-code text-[15px] font-semibold text-[#512728]">
            {agent.referralCode}
          </span>
          <Link
            href="/agent/link"
            className="h-[38px] rounded-[9px] bg-[#A15A20] hover:bg-[#84481A] text-white text-[13px] font-bold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
            Share link &amp; code
          </Link>
        </div>

        <div className="text-[12px] leading-[1.5] text-[#5C5C5C] px-2">
          Need help? <span className="font-semibold text-[#3A3A3A]">support@fendolfish.com</span>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Header */}
        <header className="min-h-[72px] bg-white border-b border-[#E5E7EB] flex items-center justify-between gap-3 px-4 md:px-8 py-2.5 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/agent" className="md:hidden inline-flex shrink-0">
              <img src="/fendol-logo.png" alt="Fendol Fish" className="h-7 w-auto" />
            </Link>
            <div className="flex flex-col min-w-0">
              <span className="text-[12px] sm:text-[13px] text-[#5C5C5C]">Tue 17 Nov 2026</span>
              <span className="text-[15px] sm:text-[17px] font-bold truncate">
                Good morning, {agent.firstName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 relative" ref={menuRef}>
            <Link
              href="/agent/notifications"
              aria-label={`Notifications, ${unreadCount} unread`}
              className="relative w-11 h-11 rounded-[10px] border border-[#E5E7EB] bg-white hover:bg-[#F8F9FA] inline-flex items-center justify-center text-[#1F1F1F] transition-colors"
            >
              <Bell className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
              {unreadCount > 0 ? (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-[#D96822] text-[#1F1F1F] text-[11px] font-extrabold flex items-center justify-center border-2 border-white">
                  {unreadCount}
                </span>
              ) : null}
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Account menu"
              className="h-11 inline-flex items-center gap-2.5 pl-1 pr-2.5 rounded-[10px] border border-[#E5E7EB] bg-white hover:bg-[#F8F9FA] cursor-pointer transition-colors"
            >
              <span className="w-[34px] h-[34px] rounded-full bg-[#512728] text-white text-[13px] font-bold flex items-center justify-center">
                {agent.initials}
              </span>
              <span className="hidden sm:inline text-[14px] font-bold text-[#1F1F1F]">
                {agent.firstName}
              </span>
              <ChevronDown className="w-4 h-4 text-[#5C5C5C]" aria-hidden="true" />
            </button>

            {menuOpen ? (
              <div
                role="menu"
                className="absolute top-[54px] right-0 w-[248px] bg-white border border-[#E5E7EB] rounded-[14px] shadow-[0_6px_16px_-4px_rgba(16,24,40,0.14)] p-1.5 animate-fds-up z-30"
              >
                <div className="px-3 pt-2.5 pb-3 border-b border-[#F0F1F3] mb-1">
                  <div className="text-[14px] font-bold">{agent.fullname}</div>
                  <div className="text-[12px] text-[#5C5C5C] truncate">{agent.email}</div>
                  <div className="font-mono-code text-[12px] text-[#5C5C5C] mt-0.5">
                    {agent.agentId}
                  </div>
                </div>
                <Link
                  role="menuitem"
                  href="/agent/settings"
                  onClick={() => setMenuOpen(false)}
                  className="block px-3 py-2.5 rounded-[8px] text-[14px] font-semibold text-[#1F1F1F] hover:bg-[#F8F9FA]"
                >
                  My profile
                </Link>
                <Link
                  role="menuitem"
                  href="/agent/settings?tab=payout"
                  onClick={() => setMenuOpen(false)}
                  className="block px-3 py-2.5 rounded-[8px] text-[14px] font-semibold text-[#1F1F1F] hover:bg-[#F8F9FA]"
                >
                  Payout details
                </Link>
                <Link
                  role="menuitem"
                  href="/agent/notifications"
                  onClick={() => setMenuOpen(false)}
                  className="block px-3 py-2.5 rounded-[8px] text-[14px] font-semibold text-[#1F1F1F] hover:bg-[#F8F9FA]"
                >
                  Notifications
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    signOut()
                    router.push('/login')
                  }}
                  className="w-full text-left block px-3 py-2.5 rounded-[8px] text-[14px] font-semibold text-[#A1281C] hover:bg-[#FDECEA] border-t border-[#F0F1F3] mt-1 cursor-pointer bg-transparent border-x-0 border-b-0"
                >
                  Log out
                </button>
              </div>
            ) : null}
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 pb-24 md:p-8 flex flex-col gap-5 md:gap-6 w-full max-w-[1280px] min-w-0">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (M1–M6) */}
      <nav
        aria-label="Agent mobile"
        className="md:hidden fixed inset-x-0 bottom-0 z-20 h-[72px] bg-white border-t border-[#E5E7EB] grid grid-cols-5 items-center px-1 pb-1.5"
      >
        <Link
          href="/agent"
          aria-current={pathname === '/agent' ? 'page' : undefined}
          className={`h-16 flex flex-col items-center justify-center gap-0.5 ${
            pathname === '/agent' ? 'text-[#512728]' : 'text-[#5C5C5C]'
          }`}
        >
          <span
            className={`w-12 h-7 rounded-full flex items-center justify-center ${
              pathname === '/agent' ? 'bg-[#F6E8DC]' : ''
            }`}
          >
            <Home className="w-[22px] h-[22px] stroke-[1.75]" />
          </span>
          <span className="text-[11px] font-bold">Home</span>
        </Link>

        <Link
          href="/agent/activity"
          aria-current={pathname.startsWith('/agent/activity') ? 'page' : undefined}
          className={`h-16 flex flex-col items-center justify-center gap-0.5 ${
            pathname.startsWith('/agent/activity') ? 'text-[#512728]' : 'text-[#5C5C5C]'
          }`}
        >
          <span
            className={`w-12 h-7 rounded-full flex items-center justify-center ${
              pathname.startsWith('/agent/activity') ? 'bg-[#F6E8DC]' : ''
            }`}
          >
            <Activity className="w-[22px] h-[22px] stroke-[1.75]" />
          </span>
          <span className="text-[11px] font-bold">Activity</span>
        </Link>

        <button
          type="button"
          onClick={() => setShareOpen(true)}
          className="h-16 flex flex-col items-center justify-center gap-0.5 text-[#512728] border-0 bg-transparent cursor-pointer"
        >
          <span className="w-[52px] h-[52px] -mt-[26px] rounded-full bg-[#A15A20] text-white flex items-center justify-center border-4 border-white shadow-[0_6px_16px_-4px_rgba(161,90,32,0.5)]">
            <Share2 className="w-[22px] h-[22px] stroke-[1.9]" />
          </span>
          <span className="text-[11px] font-bold">Share</span>
        </button>

        <Link
          href="/agent/earnings"
          aria-current={pathname.startsWith('/agent/earnings') ? 'page' : undefined}
          className={`h-16 flex flex-col items-center justify-center gap-0.5 ${
            pathname.startsWith('/agent/earnings') ? 'text-[#512728]' : 'text-[#5C5C5C]'
          }`}
        >
          <span
            className={`w-12 h-7 rounded-full flex items-center justify-center ${
              pathname.startsWith('/agent/earnings') ? 'bg-[#F6E8DC]' : ''
            }`}
          >
            <Wallet className="w-[22px] h-[22px] stroke-[1.75]" />
          </span>
          <span className="text-[11px] font-bold">Earnings</span>
        </Link>

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-expanded={moreOpen}
          className={`h-16 flex flex-col items-center justify-center gap-0.5 border-0 bg-transparent cursor-pointer ${
            isMoreActive ? 'text-[#512728]' : 'text-[#5C5C5C]'
          }`}
        >
          <span
            className={`w-12 h-7 rounded-full flex items-center justify-center ${
              isMoreActive ? 'bg-[#F6E8DC]' : ''
            }`}
          >
            <Menu className="w-[22px] h-[22px] stroke-[1.75]" />
          </span>
          <span className="text-[11px] font-bold">More</span>
        </button>
      </nav>

      {/* Mobile Share Sheet (M2) */}
      {shareOpen ? (
        <div
          className="md:hidden fixed inset-0 z-40 bg-[#1F1414]/50 flex items-end"
          onClick={() => setShareOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Share your link and code"
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-t-[24px] p-5 pb-8 flex flex-col gap-4 animate-fds-up"
          >
            <div className="flex items-center justify-between">
              <b className="text-[18px]">Share &amp; earn</b>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-[10px] border border-[#E5E7EB] bg-white inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 h-12 bg-[#F8F9FA] border border-[#E5E7EB] rounded-[12px] pl-3 pr-1.5">
              <span className="flex-1 min-w-0 truncate font-mono-code text-[13px] font-semibold">
                {agent.referralLink}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(`https://${agent.referralLink}`, 'Referral link')}
                className="h-9 px-3 rounded-[9px] bg-[#A15A20] text-white text-[13px] font-bold border-0 inline-flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
            </div>

            <div className="flex items-stretch bg-[#FCF6F1] border-[1.5px] border-dashed border-[#E0AE86] rounded-[12px] overflow-hidden">
              <span className="flex-1 px-3.5 py-3 font-mono-code text-[18px] font-semibold text-[#512728]">
                {agent.referralCode}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(agent.referralCode, 'Referral code')}
                className="px-4 border-0 border-l-[1.5px] border-dashed border-[#E0AE86] bg-transparent text-[#84481A] text-[13px] font-bold"
              >
                Copy code
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShareOpen(false)
                  flash('Opening WhatsApp…', 'Choose a chat or group to share your referral link.', 'info')
                }}
                className="h-11 rounded-[10px] bg-[#1F7A4D] text-white text-[14px] font-bold border-0 inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </button>
              <Link
                href="/agent/link"
                onClick={() => setShareOpen(false)}
                className="h-11 rounded-[10px] border border-[#D2D5DA] bg-white text-[#1F1F1F] text-[14px] font-bold inline-flex items-center justify-center"
              >
                All share tools
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobile More Navigation Sheet (M6) */}
      {moreOpen ? (
        <div
          className="md:hidden fixed inset-0 z-40 bg-[#1F1414]/50 flex items-end"
          onClick={() => setMoreOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="More navigation"
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-t-[24px] p-5 pb-8 flex flex-col gap-3 animate-fds-up"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#F0F1F3]">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full bg-[#512728] text-white text-[13px] font-bold flex items-center justify-center">
                  {agent.initials}
                </span>
                <div>
                  <div className="text-[14px] font-bold">{agent.fullname}</div>
                  <div className="font-mono-code text-[12px] text-[#5C5C5C]">{agent.agentId}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-[10px] border border-[#E5E7EB] bg-white inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {[
              { href: '/agent/withdrawals', label: 'Withdrawals', badge: 'Open', Icon: Banknote },
              { href: '/agent/payments', label: 'Payment History', Icon: History },
              { href: '/agent/notifications', label: 'Notifications', badge: unreadCount ? `${unreadCount}` : undefined, Icon: Bell },
              { href: '/agent/settings', label: 'Profile & Settings', Icon: SlidersHorizontal },
            ].map((item) => {
              const Icon = item.Icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-3 px-3 py-3 rounded-[12px] hover:bg-[#F8F9FA] text-[#1F1F1F] font-semibold text-[15px]"
                >
                  <Icon className="w-5 h-5 text-[#512728]" />
                  <span className="flex-1">{item.label}</span>
                  {item.badge ? (
                    <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#E6F4EC] text-[#1E6B43]">
                      {item.badge}
                    </span>
                  ) : null}
                  <ChevronRight className="w-4 h-4 text-[#5C5C5C]" />
                </Link>
              )
            })}

            <button
              type="button"
              onClick={() => {
                setMoreOpen(false)
                signOut()
                router.push('/login')
              }}
              className="flex items-center gap-3 px-3 py-3 rounded-[12px] text-[#A1281C] font-semibold text-[15px] bg-transparent border-0 border-t border-[#F0F1F3] mt-1 cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      ) : null}

      <ToastHost />
    </div>
  )
}

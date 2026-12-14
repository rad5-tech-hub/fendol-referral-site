'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check } from 'lucide-react'
import { useAgentSession } from '@/context/AgentSessionContext'
import { ToastHost } from '@/components/ToastHost'

export default function WelcomePage() {
  const { agent, flash } = useAgentSession()
  const [codeCopied, setCodeCopied] = useState(false)
  const [linkCopied, setLinkCopied] = useState(false)

  const copyText = (text: string, which: 'code' | 'link') => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {})
    }
    if (which === 'code') {
      setCodeCopied(true)
      flash('Referral code copied', `${agent.referralCode} is on your clipboard.`)
      setTimeout(() => setCodeCopied(false), 2200)
    } else {
      setLinkCopied(true)
      flash('Referral link copied', `${agent.referralLink} is on your clipboard.`)
      setTimeout(() => setLinkCopied(false), 2200)
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1F1F1F]">
      <header className="bg-white border-b border-[#E5E7EB]">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-8 py-3.5 flex justify-between items-center gap-3">
          <Link href="/" className="inline-flex">
            <img src="/fendol-logo.png" alt="Fendol Fish" className="h-9 w-auto" />
          </Link>
          <div className="flex items-center gap-2.5 text-[14px] text-[#5C5C5C]">
            <span className="hidden sm:inline">Signed in as</span>
            <b className="text-[#1F1F1F]">{agent.fullname}</b>
            <span className="w-[34px] h-[34px] rounded-full bg-[#512728] text-white text-[13px] font-bold flex items-center justify-center">
              {agent.initials}
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-[1120px] mx-auto px-4 sm:px-8 pt-10 pb-20 flex flex-col gap-8">
        {/* Welcome Hero */}
        <section className="bg-[#512728] text-white rounded-[28px] p-6 sm:p-11 flex flex-wrap items-center justify-between gap-8 relative overflow-hidden">
          <svg
            aria-hidden="true"
            width="460"
            height="460"
            viewBox="0 0 460 460"
            className="pointer-events-none absolute -right-[140px] -top-[170px] opacity-[0.14]"
          >
            <circle cx="230" cy="230" r="80" fill="none" stroke="#EDCFB6" strokeWidth="2" />
            <circle cx="230" cy="230" r="145" fill="none" stroke="#EDCFB6" strokeWidth="2" />
            <circle cx="230" cy="230" r="210" fill="none" stroke="#EDCFB6" strokeWidth="2" />
          </svg>

          <div className="relative flex flex-col gap-3.5 max-w-[620px]">
            <span className="self-start inline-flex items-center gap-2 text-[13px] font-bold bg-[#E6F4EC] text-[#1E6B43] px-3 py-1.5 rounded-full">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              Account created · Active
            </span>
            <h1 className="m-0 font-display text-[32px] sm:text-[48px] leading-[1.05] font-bold tracking-[-0.02em]">
              Welcome to FENDOL Refer &amp; Earn, {agent.firstName}
            </h1>
            <p className="m-0 text-[17px] leading-[1.6] text-[#F6E8DC]">
              You’re now a FENDOL referral agent. Your details are below. Share your link or code
              with anyone who’d enjoy FENDOL’s fresh and processed fish.
            </p>
          </div>

          <div className="relative flex flex-col gap-2.5 w-full sm:w-auto">
            <Link
              href="/agent"
              className="h-[54px] px-6 rounded-[12px] bg-white hover:bg-[#FCF6F1] text-[#512728] inline-flex items-center justify-center gap-2 text-[16px] font-extrabold transition-colors"
            >
              Go to my dashboard
              <ArrowRight className="w-[18px] h-[18px]" />
            </Link>
            <Link
              href="/agent/link"
              className="h-[50px] px-[22px] rounded-[12px] border border-[#7A3F40] hover:bg-white/10 text-white inline-flex items-center justify-center text-[15px] font-bold transition-colors"
            >
              Share my link now
            </Link>
          </div>
        </section>

        {/* Permanent Identity Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-[#E5E7EB] rounded-[20px] p-6 flex flex-col gap-3">
            <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
              Agent ID
            </span>
            <span className="font-mono-code text-[26px] font-semibold">{agent.agentId}</span>
            <p className="m-0 text-[14px] leading-[1.55] text-[#5C5C5C]">
              Your account number. Quote it when you contact FENDOL support. It isn’t used for
              referrals.
            </p>
            <span className="self-start text-[11px] font-bold text-[#3F4752] bg-[#EEF0F3] px-2 py-[3px] rounded-[5px] mt-auto">
              Issued once · permanent
            </span>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-[20px] p-6 flex flex-col gap-3">
            <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
              Referral code · walk-in
            </span>
            <div className="flex items-stretch bg-[#FCF6F1] border-[1.5px] border-dashed border-[#E0AE86] rounded-[14px] overflow-hidden">
              <span className="flex-1 px-3.5 py-3 font-mono-code text-[20px] sm:text-[22px] font-semibold text-[#512728] tracking-[0.03em]">
                {agent.referralCode}
              </span>
              <button
                type="button"
                onClick={() => copyText(agent.referralCode, 'code')}
                className={`shrink-0 px-4 border-0 cursor-pointer text-[14px] font-bold transition-colors ${
                  codeCopied
                    ? 'bg-[#E6F4EC] text-[#1E6B43]'
                    : 'bg-transparent text-[#84481A] border-l-[1.5px] border-dashed border-[#E0AE86] hover:bg-[#F6E8DC]'
                }`}
              >
                {codeCopied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="m-0 text-[14px] leading-[1.55] text-[#5C5C5C]">
              Customers give this code when buying at a FENDOL outlet.
            </p>
            <span className="self-start text-[11px] font-bold text-[#3F4752] bg-[#EEF0F3] px-2 py-[3px] rounded-[5px] mt-auto">
              Unique · issued once · can’t be changed
            </span>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-[20px] p-6 flex flex-col gap-3">
            <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
              Referral link · online
            </span>
            <div className="flex items-center gap-2 h-[52px] bg-[#F8F9FA] border border-[#E5E7EB] rounded-[12px] pl-3 pr-1.5">
              <span className="flex-1 min-w-0 truncate font-mono-code text-[14px] font-semibold">
                {agent.referralLink}
              </span>
              <button
                type="button"
                onClick={() => copyText(`https://${agent.referralLink}`, 'link')}
                className={`shrink-0 h-10 px-3.5 rounded-[9px] border-0 cursor-pointer text-[14px] font-bold transition-colors ${
                  linkCopied
                    ? 'bg-[#E6F4EC] text-[#1E6B43]'
                    : 'bg-[#A15A20] hover:bg-[#84481A] text-white'
                }`}
              >
                {linkCopied ? 'Copied' : 'Copy link'}
              </button>
            </div>
            <p className="m-0 text-[14px] leading-[1.55] text-[#5C5C5C]">
              Online shoppers who use this link have your code filled in at checkout.
            </p>
            <span className="self-start text-[11px] font-bold text-[#3F4752] bg-[#EEF0F3] px-2 py-[3px] rounded-[5px] mt-auto">
              Unique · tied to your code
            </span>
          </div>
        </section>

        {/* What happens next */}
        <section className="bg-white border border-[#E5E7EB] rounded-[20px] p-7 flex flex-col gap-5">
          <h2 className="m-0 text-[20px] font-bold">What happens next</h2>
          <ol className="list-none m-0 p-0 grid grid-cols-1 md:grid-cols-3 gap-5">
            <li className="flex gap-3.5">
              <span className="shrink-0 w-8 h-8 rounded-full bg-[#512728] text-white font-extrabold text-[14px] flex items-center justify-center">
                1
              </span>
              <div className="flex flex-col gap-1">
                <b className="text-[15px]">Share your link or code</b>
                <span className="text-[14px] leading-[1.55] text-[#5C5C5C]">
                  WhatsApp sharing is built in, with a ready-made message.
                </span>
              </div>
            </li>
            <li className="flex gap-3.5">
              <span className="shrink-0 w-8 h-8 rounded-full bg-[#512728] text-white font-extrabold text-[14px] flex items-center justify-center">
                2
              </span>
              <div className="flex flex-col gap-1">
                <b className="text-[15px]">Track referrals as they happen</b>
                <span className="text-[14px] leading-[1.55] text-[#5C5C5C]">
                  Each purchase appears as pending, then confirmed once it’s fulfilled and verified.
                </span>
              </div>
            </li>
            <li className="flex gap-3.5">
              <span className="shrink-0 w-8 h-8 rounded-full bg-[#512728] text-white font-extrabold text-[14px] flex items-center justify-center">
                3
              </span>
              <div className="flex flex-col gap-1">
                <b className="text-[15px]">Add your bank details</b>
                <span className="text-[14px] leading-[1.55] text-[#5C5C5C]">
                  You’ll need a verified account before your first withdrawal. You can add it any
                  time in Settings.
                </span>
              </div>
            </li>
          </ol>
        </section>
      </main>
      <ToastHost />
    </div>
  )
}

'use client'

import React, { useState } from 'react'
import {
  AlertCircle,
  Check,
  Copy,
  Globe,
  Info,
  Mail,
  MessageCircle,
  MessageSquare,
  Share2,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react'
import { useAgentSession } from '@/context/AgentSessionContext'

type TemplateKey = 'friendly' | 'business' | 'short'

const ATTRIBUTION_SCENARIOS = [
  {
    t: 'Customer buys online via your link',
    tag: 'Programme rule',
    tagBg: '#E6F4EC',
    tagFg: '#1E6B43',
    flow: ['Opens link', 'Code auto-filled', 'Order delivered'],
    d: 'When a shopper opens your referral link and completes a qualifying purchase, your code is automatically attached at checkout.',
    ot: 'Credited to you.',
    o: 'Commission is pending until delivery is verified.',
    obg: '#E6F4EC',
    ofg: '#1E6B43',
  },
  {
    t: 'Walk-in customer gives your code',
    tag: 'Programme rule',
    tagBg: '#E6F4EC',
    tagFg: '#1E6B43',
    flow: ['Gives code', 'Staff records sale', 'Payment verified'],
    d: 'At any FENDOL outlet, the customer quotes your referral code and staff record it on the point-of-sale receipt.',
    ot: 'Credited to you.',
    o: 'Confirmed once payment is verified by FENDOL.',
    obg: '#E6F4EC',
    ofg: '#1E6B43',
  },
  {
    t: 'Same customer buys again later',
    tag: 'Programme rule',
    tagBg: '#E6F4EC',
    tagFg: '#1E6B43',
    flow: ['1st purchase credited', 'Returns later', 'Repeat rate applied'],
    d: 'The agent credited on a customer’s first qualifying purchase keeps that customer for subsequent orders.',
    ot: 'Still credited to you.',
    o: 'Tiered rate applies (5% → 4% → 3% → 2% → 1%).',
    obg: '#E8F0FB',
    ofg: '#1D4E89',
  },
  {
    t: 'Another agent’s code is used for your customer',
    tag: 'Programme rule',
    tagBg: '#E6F4EC',
    tagFg: '#1E6B43',
    flow: ['Existing customer', 'Different code', 'Flagged'],
    d: 'Credit does not switch automatically. FENDOL pauses the commission and reviews the attribution conflict.',
    ot: 'Marked “Under review”.',
    o: 'Visible in your Referral Activity with the reason shown.',
    obg: '#F6E8DC',
    ofg: '#84481A',
  },
  {
    t: 'Buying with your own details',
    tag: 'Programme rule',
    tagBg: '#E6F4EC',
    tagFg: '#1E6B43',
    flow: ['Own account/phone', 'Code applied', 'Blocked'],
    d: 'Self-referrals do not qualify for referral commission under FENDOL’s programme rules.',
    ot: 'Marked “Invalid”.',
    o: '₦0.00 commission due; recorded transparently in activity.',
    obg: '#FDECEA',
    ofg: '#A1281C',
  },
]

export default function AgentLinkCodePage() {
  const { agent, flash } = useAgentSession()
  const [linkCopied, setLinkCopied] = useState(false)
  const [codeCopied, setCodeCopied] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [tpl, setTpl] = useState<TemplateKey>('friendly')
  const [customMsg, setCustomMsg] = useState<string | null>(null)

  const templates: Record<TemplateKey, string> = {
    friendly: `Hi! I buy my fish from FENDOL: fresh catfish, smoked fish and more, and the quality is great. Order online with my link ${agent.referralLink}, or give my code ${agent.referralCode} when you buy at a FENDOL outlet.`,
    business: `Good day! If your restaurant or shop needs a reliable supply of fresh and processed fish, try FENDOL. Order online at ${agent.referralLink}, or quote referral code ${agent.referralCode} at any FENDOL outlet.`,
    short: `Fresh fish from FENDOL: ${agent.referralLink} · in-store code: ${agent.referralCode}`,
  }

  const msg = customMsg === null ? templates[tpl] : customMsg

  const copyValue = (val: string, kind: 'link' | 'code' | 'msg') => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(val).catch(() => {})
    }
    if (kind === 'link') {
      setLinkCopied(true)
      flash('Referral link copied', `${agent.referralLink} is on your clipboard.`)
      setTimeout(() => setLinkCopied(false), 2000)
    } else if (kind === 'code') {
      setCodeCopied(true)
      flash('Referral code copied', `${agent.referralCode} is on your clipboard.`)
      setTimeout(() => setCodeCopied(false), 2000)
    } else {
      flash('Message copied', 'Paste it into WhatsApp, SMS or any chat app.')
    }
  }

  const shareWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer')
    }
    flash('Opening WhatsApp…', 'Choose a chat or group to send your message to.', 'info')
  }

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[28px] leading-9 font-bold tracking-[-0.01em]">
          My referral link &amp; code
        </h1>
        <p className="m-0 text-[15px] text-[#5C5C5C]">
          Both are unique to you, and every purchase made with them is credited to your account.
        </p>
      </div>

      {/* Primary Link & Code Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white border border-[#E5E7EB] rounded-[20px] p-6 sm:p-[26px] flex flex-col gap-[18px]">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-[12px] bg-[#FCF6F1] text-[#A15A20] flex items-center justify-center">
              <Globe className="w-[22px] h-[22px]" aria-hidden="true" />
            </span>
            <div>
              <h2 className="m-0 text-[18px] font-bold">Referral link</h2>
              <span className="text-[13px] text-[#5C5C5C]">
                For customers buying on the FENDOL website
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 h-14 bg-[#F8F9FA] border border-[#E5E7EB] rounded-[14px] pl-4 pr-1.5">
            <span className="flex-1 min-w-0 truncate font-mono-code text-[15px] sm:text-[16px] font-semibold">
              {agent.referralLink}
            </span>
            <button
              type="button"
              onClick={() => copyValue(`https://${agent.referralLink}`, 'link')}
              className={`shrink-0 h-11 px-4 rounded-[10px] border-0 cursor-pointer text-[14px] font-bold inline-flex items-center gap-1.5 transition-colors ${
                linkCopied
                  ? 'bg-[#E6F4EC] text-[#1E6B43]'
                  : 'bg-[#A15A20] hover:bg-[#84481A] text-white'
              }`}
            >
              {linkCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {linkCopied ? 'Copied' : 'Copy link'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={shareWhatsApp}
              className="h-12 rounded-[12px] border-0 bg-[#1F7A4D] hover:bg-[#175F3B] text-white text-[15px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <MessageCircle className="w-[18px] h-[18px]" aria-hidden="true" />
              Share on WhatsApp
            </button>
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="h-12 rounded-[12px] border border-[#D2D5DA] bg-white hover:bg-[#F8F9FA] text-[#1F1F1F] text-[15px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Share2 className="w-[18px] h-[18px]" aria-hidden="true" />
              Share link
            </button>
          </div>

          <p className="m-0 text-[13px] leading-[1.55] text-[#5C5C5C]">
            When someone opens your link, your code is filled in at checkout automatically, so they
            don’t have to type it.
          </p>
        </section>

        <section className="bg-white border border-[#E5E7EB] rounded-[20px] p-6 sm:p-[26px] flex flex-col gap-[18px]">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-[12px] bg-[#E8F0FB] text-[#1D4E89] flex items-center justify-center">
              <Store className="w-[22px] h-[22px]" aria-hidden="true" />
            </span>
            <div>
              <h2 className="m-0 text-[18px] font-bold">Referral code</h2>
              <span className="text-[13px] text-[#5C5C5C]">
                For walk-in customers at a FENDOL outlet
              </span>
            </div>
          </div>

          <div className="flex items-stretch bg-[#FCF6F1] border-[1.5px] border-dashed border-[#E0AE86] rounded-[16px] overflow-hidden">
            <div className="flex-1 px-5 py-[18px] flex flex-col gap-1 min-w-0">
              <span className="text-[11px] font-bold tracking-[0.1em] uppercase text-[#84481A]">
                Referral code
              </span>
              <span className="font-mono-code text-[24px] sm:text-[32px] font-semibold tracking-[0.04em] text-[#512728] break-all">
                {agent.referralCode}
              </span>
            </div>
            <button
              type="button"
              onClick={() => copyValue(agent.referralCode, 'code')}
              className={`shrink-0 w-[108px] border-0 border-l-[1.5px] border-dashed border-[#E0AE86] cursor-pointer text-[13px] font-bold flex flex-col items-center justify-center gap-1.5 transition-colors ${
                codeCopied
                  ? 'bg-[#E6F4EC] text-[#1E6B43]'
                  : 'bg-transparent text-[#84481A] hover:bg-[#F6E8DC]'
              }`}
            >
              {codeCopied ? <Check className="w-[22px] h-[22px]" /> : <Copy className="w-[22px] h-[22px]" />}
              <span>{codeCopied ? 'Copied' : 'Copy code'}</span>
            </button>
          </div>

          <p className="m-0 text-[14px] leading-[1.6] text-[#3A3A3A]">
            The customer gives this code when paying in person. FENDOL staff enter it with the sale,
            and the referral is credited to you once the sale is completed and payment is verified.
          </p>
        </section>
      </div>

      {/* Guidance Banner */}
      <section className="bg-[#512728] text-white rounded-[20px] px-6 sm:px-7 py-6 flex flex-wrap gap-5 items-center">
        <span className="shrink-0 w-12 h-12 rounded-[14px] bg-[#6A3536] text-[#EDCFB6] flex items-center justify-center">
          <Info className="w-6 h-6" aria-hidden="true" />
        </span>
        <p className="flex-1 basis-[460px] m-0 text-[16px] sm:text-[17px] leading-[1.6] text-white">
          Share your referral link with customers purchasing online. For walk-in purchases, simply
          give them your referral code to present at the point of sale.
        </p>
      </section>

      {/* Ready-made Message + QR Placeholder */}
      <div className="flex flex-wrap gap-5 items-start">
        <section className="flex-[1.4] basis-[500px] min-w-0 bg-white border border-[#E5E7EB] rounded-[20px] p-6 sm:p-[26px] flex flex-col gap-4">
          <div className="flex flex-wrap justify-between gap-3 items-start">
            <div>
              <h2 className="m-0 text-[18px] font-bold">Ready-made message</h2>
              <p className="m-0 mt-0.5 text-[13px] text-[#5C5C5C]">
                Pick a style, edit it if you like, then copy it or send it on WhatsApp.
              </p>
            </div>
            <div
              role="group"
              aria-label="Message style"
              className="inline-flex p-1 bg-[#F2F3F5] rounded-[12px] gap-0.5"
            >
              {(
                [
                  ['friendly', 'Friendly'],
                  ['business', 'For businesses'],
                  ['short', 'Short'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={tpl === k}
                  onClick={() => {
                    setTpl(k)
                    setCustomMsg(null)
                  }}
                  className={`h-8 px-3 rounded-[8px] border-0 text-[12px] font-bold cursor-pointer ${
                    tpl === k
                      ? 'bg-white text-[#1F1F1F] shadow-[0_1px_2px_rgba(16,24,40,0.1)]'
                      : 'bg-transparent text-[#5C5C5C]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <label htmlFor="share-msg" className="sr-only">
            Message text
          </label>
          <textarea
            id="share-msg"
            rows={5}
            value={msg}
            onChange={(e) => setCustomMsg(e.target.value)}
            className="w-full border border-[#D2D5DA] focus:border-[#A15A20] outline-none rounded-[12px] px-4 py-3.5 text-[15px] leading-[1.6] text-[#1F1F1F] resize-y bg-white"
          />

          <div className="flex flex-wrap justify-between items-center gap-2.5">
            <span className="text-[12px] text-[#5C5C5C]">
              {msg.length} characters · includes your link and code
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => copyValue(msg, 'msg')}
                className="h-11 px-4 rounded-[10px] border border-[#D2D5DA] bg-white hover:bg-[#F8F9FA] text-[14px] font-bold cursor-pointer"
              >
                Copy message
              </button>
              <button
                type="button"
                onClick={shareWhatsApp}
                className="h-11 px-4 rounded-[10px] border-0 bg-[#1F7A4D] hover:bg-[#175F3B] text-white text-[14px] font-bold cursor-pointer"
              >
                Send on WhatsApp
              </button>
            </div>
          </div>
        </section>

        <section className="flex-1 basis-[340px] min-w-0 flex flex-col gap-5">
          <div className="bg-[#F8F9FA] border border-dashed border-[#D2D5DA] rounded-[20px] px-6 py-5 flex gap-4 items-center">
            <span className="shrink-0 w-16 h-16 rounded-[12px] bg-white border border-[#E5E7EB] grid grid-cols-4 gap-[3px] p-2">
              {[1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0].map((v, i) => (
                <span
                  key={i}
                  className={v ? 'bg-[#D2D5DA] rounded-[2px]' : 'bg-[#F2F3F5]'}
                />
              ))}
            </span>
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-2">
                <b className="text-[15px] text-[#3A3A3A]">Printable QR code</b>
                <span className="text-[11px] font-bold text-[#3F4752] bg-[#EEF0F3] px-[7px] py-0.5 rounded-[4px]">
                  Coming later
                </span>
              </span>
              <span className="text-[13px] leading-[1.5] text-[#5C5C5C]">
                A QR version of your link for posters and shop counters will be available in a
                future release.
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Attribution Rules */}
      <section className="bg-white border border-[#E5E7EB] rounded-[20px] p-6 sm:p-[26px] flex flex-col gap-[18px]">
        <div className="flex flex-wrap justify-between items-end gap-3">
          <div>
            <h2 className="m-0 text-[20px] font-bold">How referrals are credited to you</h2>
            <p className="m-0 mt-1 text-[14px] text-[#5C5C5C]">
              The same rules apply to commission calculations and to how FENDOL resolves disputes.
            </p>
          </div>
          <span className="text-[12px] text-[#5C5C5C]">Standard 2026 programme rules</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {ATTRIBUTION_SCENARIOS.map((c) => (
            <article
              key={c.t}
              className="border border-[#E5E7EB] rounded-[16px] p-[18px] flex flex-col gap-3 bg-white"
            >
              <div className="flex justify-between items-start gap-2.5">
                <h3 className="m-0 text-[15px] font-bold leading-[1.4]">{c.t}</h3>
                <span
                  className="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-[5px]"
                  style={{ backgroundColor: c.tagBg, color: c.tagFg }}
                >
                  {c.tag}
                </span>
              </div>
              <div aria-hidden="true" className="flex flex-wrap items-center gap-1.5">
                {c.flow.map((step, i) => (
                  <span key={step} className="inline-flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold bg-[#F8F9FA] border border-[#E5E7EB] px-2 py-0.5 rounded-[6px] text-[#3A3A3A]">
                      {step}
                    </span>
                    {i < c.flow.length - 1 ? (
                      <span className="text-[#A3A3A3] text-[12px]">→</span>
                    ) : null}
                  </span>
                ))}
              </div>
              <p className="m-0 text-[14px] leading-[1.55] text-[#3A3A3A]">{c.d}</p>
              <div
                className="mt-auto flex gap-2 items-start rounded-[10px] px-3 py-2.5 text-[13px] leading-[1.5]"
                style={{ backgroundColor: c.obg }}
              >
                <ShieldCheck
                  className="w-4 h-4 shrink-0 mt-0.5"
                  style={{ color: c.ofg }}
                  aria-hidden="true"
                />
                <span>
                  <b style={{ color: c.ofg }}>{c.ot}</b> {c.o}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Share Link Modal */}
      {sheetOpen ? (
        <div
          className="fixed inset-0 z-40 bg-[#1F1414]/48 flex items-center justify-center p-6"
          onClick={() => setSheetOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sheet-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] bg-white rounded-[24px] p-6 flex flex-col gap-[18px] shadow-[0_24px_48px_-12px_rgba(16,24,40,0.3)] animate-fds-up"
          >
            <div className="flex justify-between items-center">
              <h3 id="sheet-title" className="m-0 text-[19px] font-bold">
                Share your referral link
              </h3>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close"
                className="w-10 h-10 rounded-[10px] border border-[#E5E7EB] bg-white cursor-pointer inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="font-mono-code text-[14px] font-semibold bg-[#F8F9FA] border border-[#E5E7EB] rounded-[12px] px-3.5 py-3 truncate">
              {agent.referralLink}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                {
                  label: 'WhatsApp',
                  bg: '#E6F4EC',
                  fg: '#1F7A4D',
                  Icon: MessageCircle,
                  go: () => {
                    setSheetOpen(false)
                    shareWhatsApp()
                  },
                },
                {
                  label: 'Copy link',
                  bg: '#FCF6F1',
                  fg: '#A15A20',
                  Icon: Copy,
                  go: () => {
                    setSheetOpen(false)
                    copyValue(`https://${agent.referralLink}`, 'link')
                  },
                },
                {
                  label: 'SMS',
                  bg: '#E8F0FB',
                  fg: '#1D4E89',
                  Icon: MessageSquare,
                  go: () => {
                    setSheetOpen(false)
                    flash('Opening Messages…', 'Your referral link is ready to send.', 'info')
                  },
                },
                {
                  label: 'Email',
                  bg: '#F2F3F5',
                  fg: '#3A3A3A',
                  Icon: Mail,
                  go: () => {
                    setSheetOpen(false)
                    flash('Opening Mail…', 'Your referral link is ready to send.', 'info')
                  },
                },
              ].map((t) => {
                const Icon = t.Icon
                return (
                  <button
                    key={t.label}
                    type="button"
                    onClick={t.go}
                    className="h-[88px] rounded-[14px] border border-[#E5E7EB] bg-white hover:bg-[#F8F9FA] cursor-pointer flex flex-col items-center justify-center gap-2 text-[13px] font-bold text-[#1F1F1F]"
                  >
                    <span
                      className="w-10 h-10 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: t.bg, color: t.fg }}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    {t.label}
                  </button>
                )
              })}
            </div>
            <div className="flex items-start gap-2 text-[12px] text-[#5C5C5C]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Customers who open your link have {agent.referralCode} auto-applied.</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

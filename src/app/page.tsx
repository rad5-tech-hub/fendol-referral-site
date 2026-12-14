'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowRight,
  Banknote,
  Bell,
  Check,
  Globe,
  Link2,
  Minus,
  Plus,
  Share2,
  Shield,
  ShieldCheck,
  Store,
  User,
  Wallet,
} from 'lucide-react'

const STEPS = [
  {
    n: '01',
    t: 'Register as an agent',
    d: 'Sign up free with your name, email, phone number and a password. Your account is active straight away.',
    Icon: User,
  },
  {
    n: '02',
    t: 'Get your link and code',
    d: 'A unique referral link for online shoppers and a referral code for walk-in customers.',
    Icon: Link2,
  },
  {
    n: '03',
    t: 'Share with people you know',
    d: 'Share on WhatsApp, social media or in person with family, neighbours, restaurants and local buyers.',
    Icon: Share2,
  },
  {
    n: '04',
    t: 'Earn when the purchase is verified',
    d: 'Once the referred customer’s purchase is completed and verified by FENDOL, your commission is confirmed.',
    Icon: ShieldCheck,
  },
]

const BENEFITS = [
  {
    t: 'Earn on every purchase',
    d: 'Earn on a referred customer’s first purchase and their later ones too, at the rate for each purchase.',
    pts: ['Online and walk-in sales count', 'Commission on verified purchases'],
    Icon: Wallet,
    dark: true,
  },
  {
    t: 'Track every referral',
    d: 'Each referral appears with its order reference, channel, date, rate and status. Customer details stay private.',
    pts: ['Online and walk-in tabs', 'Clear status with reasons'],
    Icon: Activity,
    dark: false,
  },
  {
    t: 'Transparent records',
    d: 'See pending, confirmed, available and withdrawn amounts. Refunds appear as separate reversal entries, never silent edits.',
    pts: ['Rate shown on every record', 'Downloadable statements'],
    Icon: Shield,
    dark: false,
  },
  {
    t: 'Simple withdrawals',
    d: 'Request confirmed earnings on scheduled withdrawal days, paid by bank transfer with a payment reference.',
    pts: ['Partial withdrawals allowed', 'Track every request'],
    Icon: Banknote,
    dark: false,
  },
]

const COMMISSION_EXAMPLE = [
  { p: '1st purchase', r: 5 },
  { p: '2nd purchase', r: 4 },
  { p: '3rd purchase', r: 3 },
  { p: '4th purchase', r: 2 },
  { p: '5th purchase', r: 1 },
]

const CHANNELS = [
  {
    t: 'Online',
    sub: 'On the FENDOL website',
    bg: '#FCF6F1',
    fg: '#A15A20',
    Icon: Globe,
    d: 'Customers buy on the FENDOL website through your referral link, which fills in your code at checkout.',
    steps: [
      { n: 1, t: 'You share your referral link' },
      { n: 2, t: 'The customer orders; your code is already filled in' },
      { n: 3, t: 'After delivery and verification, your commission is confirmed' },
    ],
    shareLabel: 'Share',
    share: 'fendolfish.com/refer/CIA0098',
  },
  {
    t: 'Walk-in',
    sub: 'At a FENDOL outlet',
    bg: '#E8F0FB',
    fg: '#1D4E89',
    Icon: Store,
    d: 'Customers give your referral code when buying directly from FENDOL, and staff record it with the sale.',
    steps: [
      { n: 1, t: 'You give the customer your referral code' },
      { n: 2, t: 'They give it at the point of sale' },
      { n: 3, t: 'Once payment is verified, your commission is confirmed' },
    ],
    shareLabel: 'Give',
    share: 'FEND-CIA-0098',
  },
]

const TRUST_ITEMS = [
  {
    t: 'Every purchase is tracked',
    d: 'Your link fills in your code at checkout, and staff record your code with walk-in sales. Each referral is stored with its order reference, channel and date.',
    Icon: Activity,
  },
  {
    t: 'Commissions are verified',
    d: 'Commission is confirmed only after delivery (online) or payment (walk-in) is verified. Duplicates, self-referrals and disputed customers are reviewed by FENDOL.',
    Icon: ShieldCheck,
  },
  {
    t: 'Payouts are traceable',
    d: 'FENDOL’s Finance team pays approved withdrawals to your verified bank account and records a payment reference you can see in your payment history.',
    Icon: Banknote,
  },
]

const FAQS: [string, string][] = [
  [
    'Who can become an agent?',
    'Anyone with a valid email address and phone number can register for free, and the account is active as soon as you sign up. FENDOL’s Terms & Conditions set out who is eligible, including any rules for FENDOL staff.',
  ],
  [
    'How do I get my referral link and code?',
    'You get them straight after registering, along with your Agent ID. Find them any time under “My Referral Link” in your dashboard. The link is for online shoppers; the code is for people buying in person.',
  ],
  [
    'How are commissions calculated?',
    'You earn a percentage of the product subtotal after discounts (delivery excluded). The percentage depends on whether it’s that customer’s 1st, 2nd, 3rd, 4th or a later purchase, under FENDOL’s commission structure at the time of the purchase. Your dashboard shows the rate applied to every order.',
  ],
  [
    'When are commissions confirmed?',
    'A commission is recorded as pending after a successful purchase. Online orders are confirmed after delivery is completed and verified; walk-in sales are confirmed after payment is verified. Once confirmed, the amount is available to withdraw.',
  ],
  [
    'When can I withdraw?',
    'On the withdrawal days FENDOL sets, you can request any amount of your confirmed, unpaid commission within the minimum and maximum limits. Any charges and the expected payment date are shown before you confirm. FENDOL’s Finance team pays approved requests to your verified bank account.',
  ],
  [
    'What happens when a customer requests a refund?',
    'If the order is refunded before the commission is confirmed, it’s cancelled and no commission is due. If it’s refunded after confirmation, a separate reversal entry is added; if you’ve already been paid, the amount comes off your future available earnings. Your original records are never deleted or changed.',
  ],
  [
    'Can another agent receive credit for the same customer?',
    'No, not automatically. The agent whose link or code is used for a customer’s first qualifying purchase keeps that customer for their later purchases. If another agent’s code is used for the same customer, FENDOL reviews it instead of switching the credit.',
  ],
  [
    'Can I refer customers both online and in person?',
    'Yes. Online purchases are linked to you through your referral link or code at checkout. In-person purchases are linked when the customer gives your code and FENDOL staff record it with the sale.',
  ],
]

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(2)

  return (
    <div className="min-h-screen bg-[#FBF8F4] text-[#1F1F1F]">
      {/* Navigation */}
      <nav
        aria-label="Main"
        className="max-w-[1200px] mx-auto px-5 sm:px-8 py-[22px] flex flex-wrap items-center justify-between gap-4"
      >
        <Link href="#top" className="inline-flex items-center">
          <img src="/fendol-logo.png" alt="Fendol Fish — home" className="h-[38px] w-auto" />
        </Link>

        <div className="hidden md:flex flex-wrap gap-1 text-[15px] font-semibold bg-white/70 border border-[#F0E4D8] rounded-full p-1">
          <a href="#how" className="px-4 py-[9px] rounded-full text-[#3A3A3A] hover:text-[#512728] transition-colors">
            How it works
          </a>
          <a href="#benefits" className="px-4 py-[9px] rounded-full text-[#3A3A3A] hover:text-[#512728] transition-colors">
            Benefits
          </a>
          <a href="#commission" className="px-4 py-[9px] rounded-full text-[#3A3A3A] hover:text-[#512728] transition-colors">
            Commission
          </a>
          <a href="#faqs" className="px-4 py-[9px] rounded-full text-[#3A3A3A] hover:text-[#512728] transition-colors">
            FAQs
          </a>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            href="/login"
            className="h-[44px] px-3.5 inline-flex items-center text-[15px] font-bold text-[#512728] hover:text-[#84481A] transition-colors"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="h-[44px] px-[18px] rounded-full bg-[#512728] hover:bg-[#3B1B1C] text-white inline-flex items-center text-[15px] font-bold transition-colors"
          >
            Start earning
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <header id="top" className="relative overflow-hidden px-5 sm:px-6 pt-10 sm:pt-12 pb-[72px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[420px] w-[1100px] h-[560px] -translate-x-1/2"
        >
          <div className="absolute left-[6%] top-[40px] w-[420px] h-[360px] rounded-full bg-[#F6B98A] blur-[90px] opacity-55" />
          <div className="absolute left-[36%] top-0 w-[380px] h-[320px] rounded-full bg-[#D96822] blur-[110px] opacity-30" />
          <div className="absolute right-[4%] top-[80px] w-[400px] h-[340px] rounded-full bg-[#F3C7A2] blur-[90px] opacity-60" />
          <div className="absolute left-[44%] top-[260px] w-[260px] h-[220px] rounded-full bg-[#8A4A3A] blur-[100px] opacity-22" />
        </div>

        <div className="relative max-w-[900px] mx-auto flex flex-col items-center text-center gap-6">
          <span className="inline-flex items-center gap-2.5 text-[14px] font-semibold text-[#512728] bg-white border border-[#F0E4D8] py-1.5 pr-3.5 pl-1.5 rounded-full shadow-[0_1px_2px_rgba(81,39,40,0.06)]">
            <span className="text-[12px] font-extrabold text-white bg-[#D96822] px-[9px] py-[3px] rounded-full">
              New
            </span>
            The FENDOL referral programme is open
          </span>

          <h1 className="m-0 font-display text-[42px] sm:text-[60px] lg:text-[76px] leading-[1.06] font-bold tracking-[-0.03em] text-[#2A1414] flex flex-col items-center gap-1">
            <span className="block">Share the goodness.</span>
            <span className="block text-[#B06426]">Earn as you refer.</span>
          </h1>

          <p className="m-0 text-[17px] sm:text-[19px] leading-[1.6] text-[#4A4A4A] max-w-[620px]">
            Recommend FENDOL’s fresh and processed fish to people you know. When their purchase is
            completed and verified, you earn a commission, whether they buy online or at our outlet.
          </p>

          <div className="flex flex-wrap justify-center gap-3 items-center">
            <Link
              href="/register"
              className="h-[56px] px-7 rounded-full bg-[#A15A20] hover:bg-[#84481A] text-white inline-flex items-center gap-2.5 text-[17px] font-bold shadow-[0_10px_24px_-8px_rgba(161,90,32,0.55)] transition-colors"
            >
              Start earning
              <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
            </Link>
            <Link
              href="/login"
              className="h-[56px] px-[22px] rounded-full bg-white/80 hover:bg-white border border-[#E8DCCF] text-[#1F1F1F] inline-flex items-center text-[16px] font-bold transition-colors"
            >
              Already an agent? Log in
            </Link>
          </div>

          <p className="m-0 text-[13px] text-[#5C5C5C]">
            Free to join · Commission on verified purchases only · Earnings depend on your referrals
            and aren’t guaranteed
          </p>
        </div>

        {/* Hero 4-Step Visual Stage */}
        <div className="relative max-w-[1120px] mx-auto mt-14 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px_minmax(0,1fr)] gap-5 lg:gap-7 items-center">
          {/* Left column: Steps 1 & 2 */}
          <div className="flex flex-col gap-[22px] lg:items-end">
            <div className="w-full lg:max-w-[310px] bg-white rounded-[22px] p-4 shadow-[0_24px_48px_-18px_rgba(81,39,40,0.28)] flex flex-col gap-3 animate-fds-float">
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-extrabold text-white bg-[#512728] w-[22px] h-[22px] rounded-full flex items-center justify-center">
                  1
                </span>
                <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#84481A]">
                  Agent shares
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-full bg-[#512728] text-white font-bold text-[14px] flex items-center justify-center">
                  CA
                </span>
                <div>
                  <b className="text-[14px]">Chioma</b>
                  <div className="text-[12px] text-[#5C5C5C]">FENDOL agent · Lagos</div>
                </div>
              </div>
              <div className="bg-[#E9F6EE] rounded-[14px_14px_14px_4px] px-3 py-2.5 text-[13px] leading-[1.5] text-[#1F1F1F] min-w-0">
                Their smoked catfish is so good! Order with my link:
                <span className="block font-mono-code text-[12px] font-semibold text-[#1F7A4D] break-all">
                  fendolfish.com/refer/CIA0098
                </span>
              </div>
            </div>

            <div className="w-full lg:max-w-[310px] lg:mr-[34px] bg-white rounded-[22px] p-4 shadow-[0_24px_48px_-18px_rgba(81,39,40,0.28)] flex flex-col gap-3 animate-fds-float-slow">
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-extrabold text-white bg-[#512728] w-[22px] h-[22px] rounded-full flex items-center justify-center">
                  2
                </span>
                <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#84481A]">
                  Customer buys
                </span>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-[10px] bg-[#512728] shrink-0 flex items-center justify-center text-[#F6B98A] text-[11px] font-bold">
                    SC
                  </div>
                  <span className="flex-1 text-[13px] font-semibold">Smoked catfish × 2</span>
                  <span className="text-[13px] font-bold tabular-nums">₦28,000</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-[10px] bg-[#EDCFB6] shrink-0 flex items-center justify-center text-[#512728] text-[11px] font-bold">
                    FC
                  </div>
                  <span className="flex-1 text-[13px] font-semibold">Fresh catfish, 3 kg</span>
                  <span className="text-[13px] font-bold tabular-nums">₦18,000</span>
                </div>
              </div>
              <div className="flex justify-between items-center gap-2 pt-2.5 border-t border-dashed border-[#E5E7EB] text-[12px]">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#1E6B43]">
                  <Check className="w-3.5 h-3.5 stroke-[2.6]" aria-hidden="true" />
                  Code FEND-CIA-0098 applied
                </span>
                <b className="text-[13px] tabular-nums">₦46,000</b>
              </div>
            </div>
          </div>

          {/* Center Arch Visual */}
          <figure className="order-first lg:order-none mx-auto relative w-[min(300px,100%)] aspect-[3/4.6] rounded-[160px_160px_32px_32px] bg-[#EDCFB6] overflow-hidden shadow-[0_30px_60px_-24px_rgba(81,39,40,0.45)] border-[6px] border-white">
            <div
              role="img"
              aria-label="FENDOL smoked and fresh catfish visual"
              className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#F3D7BE] via-[#EDCFB6] to-[#DFB08A]"
            >
              <svg
                aria-hidden="true"
                width="210"
                height="210"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#B06426"
                strokeWidth="0.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="opacity-65"
              >
                <path d="M3 12c2.5-4 7-6 11.5-4.5L20 4v16l-5.5-3.5C10 18 5.5 16 3 12zM8.5 11.2h.01M11 9.5c.8 1.6.8 3.4 0 5" />
              </svg>
            </div>
            <figcaption className="absolute inset-x-0 bottom-4 flex justify-center">
              <span className="text-[12px] font-bold bg-white/94 text-[#512728] px-3 py-[7px] rounded-full shadow-sm">
                FENDOL Fresh &amp; Smoked Fish
              </span>
            </figcaption>
          </figure>

          {/* Right column: Steps 3 & 4 */}
          <div className="flex flex-col gap-[22px] lg:items-start">
            <div className="w-full lg:max-w-[310px] lg:ml-[34px] bg-white rounded-[22px] p-4 shadow-[0_24px_48px_-18px_rgba(81,39,40,0.28)] flex flex-col gap-3 animate-fds-float-mid">
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-extrabold text-white bg-[#512728] w-[22px] h-[22px] rounded-full flex items-center justify-center">
                  3
                </span>
                <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#84481A]">
                  Purchase verified
                </span>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2.5 text-[13px]">
                  <span className="w-[22px] h-[22px] rounded-full bg-[#E6F4EC] text-[#1E6B43] flex items-center justify-center">
                    <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                  </span>
                  Order delivered
                </div>
                <div className="flex items-center gap-2.5 text-[13px]">
                  <span className="w-[22px] h-[22px] rounded-full bg-[#E6F4EC] text-[#1E6B43] flex items-center justify-center">
                    <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                  </span>
                  Verified by FENDOL
                </div>
              </div>
              <div className="flex justify-between items-center gap-2 bg-[#F8F9FA] rounded-[12px] px-3 py-2.5">
                <span className="text-[13px] text-[#3A3A3A]">2nd purchase · 4% rate</span>
                <span className="inline-flex items-center h-6 px-2 rounded-[6px] text-[12px] font-bold bg-[#E8F0FB] text-[#1D4E89]">
                  Confirmed
                </span>
              </div>
            </div>

            <div className="w-full lg:max-w-[310px] bg-[#2A1414] text-white rounded-[22px] p-4 shadow-[0_24px_48px_-18px_rgba(42,20,20,0.5)] flex flex-col gap-2.5 animate-fds-float-alt">
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-extrabold text-[#2A1414] bg-[#F6B98A] w-[22px] h-[22px] rounded-full flex items-center justify-center">
                  4
                </span>
                <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#F6B98A]">
                  Agent earns
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-[12px] bg-[#4A2626] text-[#F6B98A] flex items-center justify-center">
                  <Bell className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="flex-1">
                  <b className="text-[14px]">Commission confirmed</b>
                  <div className="text-[12px] text-[#EDCFB6]">Available to withdraw</div>
                </div>
              </div>
              <span className="font-display text-[34px] font-semibold text-white tabular-nums">
                +₦1,840.00
              </span>
              <span className="text-[11px] text-[#EDCFB6]">
                4% of ₦46,000 · illustrative example
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* How it works */}
      <section
        id="how"
        className="max-w-[1200px] mx-auto px-5 sm:px-8 py-[88px] flex flex-col gap-10"
      >
        <div className="flex flex-col items-center text-center gap-3">
          <span className="text-[13px] font-bold tracking-[0.08em] uppercase text-[#A15A20]">
            How it works
          </span>
          <h2 className="m-0 font-display text-[36px] sm:text-[48px] leading-[1.05] font-bold tracking-[-0.02em] text-[#2A1414]">
            From sign-up to commission
          </h2>
        </div>

        <ol className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEPS.map((s) => {
            const Icon = s.Icon
            return (
              <li
                key={s.n}
                className="bg-white border border-[#F0E4D8] rounded-[24px] p-[26px] flex flex-col gap-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="w-[50px] h-[50px] rounded-[14px] bg-[#FCF6F1] text-[#A15A20] flex items-center justify-center">
                    <Icon className="w-6 h-6" aria-hidden="true" />
                  </span>
                  <span className="font-display text-[36px] font-bold text-[#EDCFB6]">{s.n}</span>
                </div>
                <h3 className="m-0 text-[19px] font-bold">{s.t}</h3>
                <p className="m-0 text-[15px] leading-[1.6] text-[#5C5C5C]">{s.d}</p>
              </li>
            )
          })}
        </ol>

        <div
          role="note"
          className="flex flex-wrap items-center justify-center gap-3 text-center bg-white border border-[#F0E4D8] rounded-full px-6 py-3.5 text-[15px] text-[#1F1F1F]"
        >
          <Shield className="w-5 h-5 text-[#B06426] shrink-0" aria-hidden="true" />
          <span>
            Commission is earned on <b>successful, verified purchases</b>, not on clicks, sign-ups
            or link views.
          </span>
        </div>
      </section>

      {/* Benefits */}
      <section
        id="benefits"
        className="bg-white border-y border-[#F0E4D8]"
      >
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-[88px] flex flex-col gap-10">
          <div className="flex flex-col gap-3 max-w-[680px]">
            <span className="text-[13px] font-bold tracking-[0.08em] uppercase text-[#A15A20]">
              Programme benefits
            </span>
            <h2 className="m-0 font-display text-[36px] sm:text-[48px] leading-[1.05] font-bold tracking-[-0.02em] text-[#2A1414]">
              Earn, track and get paid, with nothing hidden
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {BENEFITS.map((b) => {
              const Icon = b.Icon
              return (
                <div
                  key={b.t}
                  className={
                    b.dark
                      ? 'bg-[#2A1414] text-white border border-[#2A1414] rounded-[24px] p-7 flex flex-col gap-3.5'
                      : 'bg-white text-[#1F1F1F] border border-[#F0E4D8] rounded-[24px] p-7 flex flex-col gap-3.5'
                  }
                >
                  <span
                    className={
                      b.dark
                        ? 'w-[50px] h-[50px] rounded-[14px] bg-[#4A2626] text-[#F6B98A] flex items-center justify-center'
                        : 'w-[50px] h-[50px] rounded-[14px] bg-[#FCF6F1] text-[#A15A20] flex items-center justify-center'
                    }
                  >
                    <Icon className="w-6 h-6" aria-hidden="true" />
                  </span>
                  <h3 className="m-0 font-display text-[24px] font-bold">{b.t}</h3>
                  <p className="m-0 text-[15px] leading-[1.6] opacity-90">{b.d}</p>
                  <ul className="m-0 p-0 list-none flex flex-col gap-2 text-[14px]">
                    {b.pts.map((pt) => (
                      <li key={pt} className="flex gap-2 items-start">
                        <Check
                          className="w-4 h-4 shrink-0 mt-0.5 stroke-[2.6]"
                          style={{ color: b.dark ? '#F6B98A' : '#1E6B43' }}
                          aria-hidden="true"
                        />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Commission example */}
      <section
        id="commission"
        className="max-w-[1200px] mx-auto px-5 sm:px-8 py-[88px] flex flex-wrap gap-12 items-center"
      >
        <div className="flex-1 basis-[380px] flex flex-col gap-4">
          <span className="text-[13px] font-bold tracking-[0.08em] uppercase text-[#A15A20]">
            How commission works
          </span>
          <h2 className="m-0 font-display text-[36px] sm:text-[44px] leading-[1.08] font-bold tracking-[-0.02em] text-[#2A1414]">
            One customer, every purchase they make
          </h2>
          <p className="m-0 text-[17px] leading-[1.6] text-[#3A3A3A]">
            When a customer you referred keeps buying from FENDOL, you keep earning. The rate
            depends on whether it’s their 1st, 2nd, 3rd, 4th or a later purchase.
          </p>
          <ul className="m-0 p-0 list-none flex flex-col gap-2.5 text-[14px] leading-[1.55] text-[#3A3A3A]">
            <li className="flex gap-2.5">
              <b className="text-[#512728] shrink-0">·</b>
              Commission is a percentage of the product subtotal after discounts. Delivery fees are
              excluded.
            </li>
            <li className="flex gap-2.5">
              <b className="text-[#512728] shrink-0">·</b>
              Each purchase keeps the rate in force on the day it was made. Rate changes apply only
              to future purchases.
            </li>
            <li className="flex gap-2.5">
              <b className="text-[#512728] shrink-0">·</b>
              FENDOL sets the rates. Your dashboard always shows the current ones.
            </li>
          </ul>
        </div>

        <div className="flex-[1.2] basis-[480px] min-w-0 bg-white border border-[#F0E4D8] rounded-[28px] p-5 sm:p-7 shadow-[0_24px_48px_-28px_rgba(81,39,40,0.3)] flex flex-col gap-[18px]">
          <div className="flex justify-between items-start gap-3">
            <div>
              <b className="text-[17px]">Example: a customer you referred</b>
              <div className="text-[13px] text-[#5C5C5C]">
                Five purchases of ₦40,000 each (product subtotal)
              </div>
            </div>
            <span className="text-[11px] font-bold text-[#84481A] bg-[#F6E8DC] px-2.5 py-1 rounded-full whitespace-nowrap">
              Hypothetical
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {COMMISSION_EXAMPLE.map((e) => (
              <div
                key={e.p}
                className="grid grid-cols-[minmax(84px,130px)_minmax(0,1fr)_36px_minmax(64px,86px)] gap-2.5 items-center text-[14px]"
              >
                <span className="font-semibold">{e.p}</span>
                <span className="h-3 rounded-[4px] bg-[#F6F1EC] overflow-hidden">
                  <span
                    className="block h-full rounded-[4px]"
                    style={{
                      width: `${e.r * 20}%`,
                      backgroundColor: e.r === 1 ? '#512728' : '#C0692A',
                    }}
                  />
                </span>
                <span className="text-right text-[#5C5C5C]">{e.r}%</span>
                <b className="text-right tabular-nums">
                  ₦{((40000 * e.r) / 100).toLocaleString('en-US')}
                </b>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-baseline pt-3.5 border-t border-[#F0E4D8]">
            <span className="text-[15px] font-bold">Total commission across 5 purchases</span>
            <span className="font-display text-[30px] font-semibold text-[#512728] tabular-nums">
              ₦6,000
            </span>
          </div>
          <p className="m-0 text-[12px] leading-[1.5] text-[#5C5C5C]">
            Based on FENDOL’s current example structure (5% · 4% · 3% · 2%, then 1% on every later
            purchase). For illustration only. Actual earnings depend on real, verified purchases.
          </p>
        </div>
      </section>

      {/* Channels */}
      <section id="channels" className="bg-white border-y border-[#F0E4D8]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-[88px] flex flex-col gap-10">
          <div className="flex flex-col gap-3 max-w-[680px]">
            <span className="text-[13px] font-bold tracking-[0.08em] uppercase text-[#A15A20]">
              How customers can purchase
            </span>
            <h2 className="m-0 font-display text-[36px] sm:text-[48px] leading-[1.05] font-bold tracking-[-0.02em] text-[#2A1414]">
              Online or in person. Both count.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {CHANNELS.map((c) => {
              const Icon = c.Icon
              return (
                <div
                  key={c.t}
                  className="border border-[#F0E4D8] rounded-[28px] p-6 sm:p-[30px] flex flex-col gap-5 bg-[#FBF8F4] min-w-0"
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className="w-14 h-14 rounded-[16px] flex items-center justify-center"
                      style={{ backgroundColor: c.bg, color: c.fg }}
                    >
                      <Icon className="w-7 h-7" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="m-0 font-display text-[28px] font-bold">{c.t}</h3>
                      <div className="text-[14px] text-[#5C5C5C]">{c.sub}</div>
                    </div>
                  </div>
                  <p className="m-0 text-[16px] leading-[1.6] text-[#3A3A3A]">{c.d}</p>
                  <ol className="m-0 p-0 list-none flex flex-col gap-3">
                    {c.steps.map((st) => (
                      <li key={st.n} className="flex gap-3 items-start text-[15px] leading-[1.5]">
                        <span className="shrink-0 w-[26px] h-[26px] rounded-full bg-white border border-[#F0E4D8] text-[13px] font-extrabold flex items-center justify-center">
                          {st.n}
                        </span>
                        {st.t}
                      </li>
                    ))}
                  </ol>
                  <div className="mt-auto bg-white rounded-[14px] px-4 py-3.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
                    <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[#5C5C5C]">
                      {c.shareLabel}
                    </span>
                    <span className="font-mono-code text-[14px] font-semibold text-[#512728] break-all">
                      {c.share}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Trust & Transparency */}
      <section
        id="trust"
        className="max-w-[1200px] mx-auto px-5 sm:px-8 py-[88px] flex flex-col gap-10"
      >
        <div className="flex flex-col items-center text-center gap-3">
          <span className="text-[13px] font-bold tracking-[0.08em] uppercase text-[#A15A20]">
            Trust &amp; transparency
          </span>
          <h2 className="m-0 font-display text-[36px] sm:text-[44px] leading-[1.08] font-bold tracking-[-0.02em] text-[#2A1414] max-w-[760px]">
            How FENDOL tracks, verifies and pays
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TRUST_ITEMS.map((t) => {
            const Icon = t.Icon
            return (
              <div
                key={t.t}
                className="bg-white border border-[#F0E4D8] rounded-[24px] p-[26px] flex flex-col gap-3"
              >
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-[12px] bg-[#2A1414] text-[#F6B98A] flex items-center justify-center">
                    <Icon className="w-[22px] h-[22px]" aria-hidden="true" />
                  </span>
                  <h3 className="m-0 text-[19px] font-bold">{t.t}</h3>
                </div>
                <p className="m-0 text-[15px] leading-[1.6] text-[#3A3A3A]">{t.d}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* FAQs */}
      <section id="faqs" className="bg-white border-t border-[#F0E4D8]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-[88px] flex flex-wrap gap-12">
          <div className="flex-1 basis-[300px] flex flex-col gap-3.5">
            <span className="text-[13px] font-bold tracking-[0.08em] uppercase text-[#A15A20]">
              FAQs
            </span>
            <h2 className="m-0 font-display text-[36px] sm:text-[44px] leading-[1.08] font-bold tracking-[-0.02em] text-[#2A1414]">
              Questions agents ask
            </h2>
            <p className="m-0 text-[16px] leading-[1.6] text-[#5C5C5C]">
              Still unsure? Contact the FENDOL team:{' '}
              <span className="border-b border-dashed border-[#B06426]">support@fendolfish.com</span>{' '}
              · <span className="border-b border-dashed border-[#B06426]">+234 800 FENDOL</span>
            </p>
          </div>

          <div className="flex-[2] basis-[600px] flex flex-col gap-2.5">
            {FAQS.map(([q, a], idx) => {
              const isOpen = openFaq === idx
              return (
                <div
                  key={q}
                  className="bg-[#FBF8F4] rounded-[18px] overflow-hidden border transition-colors"
                  style={{ borderColor: isOpen ? '#EDCFB6' : '#F0E4D8' }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full min-h-[62px] px-5 py-4 border-0 bg-transparent flex items-center justify-between gap-4 text-left cursor-pointer text-[17px] font-bold text-[#1F1F1F]"
                  >
                    <span>{q}</span>
                    <span
                      className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-colors"
                      style={{
                        backgroundColor: isOpen ? '#2A1414' : '#FFFFFF',
                        color: isOpen ? '#FFFFFF' : '#1F1F1F',
                      }}
                    >
                      {isOpen ? (
                        <Minus className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
                      ) : (
                        <Plus className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                  {isOpen ? (
                    <div className="px-5 pb-5 text-[15px] leading-[1.65] text-[#3A3A3A] max-w-[720px] animate-fds-up">
                      {a}
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-[88px]">
        <div className="relative overflow-hidden bg-[#2A1414] rounded-[36px] px-6 sm:px-10 py-16 flex flex-col items-center text-center gap-[18px]">
          <div
            aria-hidden="true"
            className="absolute left-[10%] -top-[120px] w-[420px] h-[320px] rounded-full bg-[#D96822] blur-[110px] opacity-45"
          />
          <div
            aria-hidden="true"
            className="absolute right-[8%] -bottom-[140px] w-[380px] h-[300px] rounded-full bg-[#F6B98A] blur-[110px] opacity-35"
          />
          <h2 className="relative m-0 font-display text-[36px] sm:text-[52px] leading-[1.05] font-bold text-white tracking-[-0.02em] max-w-[720px]">
            Know someone who loves good fish?
          </h2>
          <p className="relative m-0 text-[18px] leading-[1.6] text-[#F6E8DC] max-w-[560px]">
            Register free, get your referral link and code straight away, and start sharing today.
          </p>
          <div className="relative flex flex-wrap justify-center gap-3 mt-1.5">
            <Link
              href="/register"
              className="h-[56px] px-7 rounded-full bg-white hover:bg-[#FCF6F1] text-[#2A1414] inline-flex items-center text-[17px] font-extrabold transition-colors"
            >
              Start earning
            </Link>
            <Link
              href="/login"
              className="h-[56px] px-6 rounded-full border border-[#6A3536] hover:bg-white/10 text-white inline-flex items-center text-[16px] font-bold transition-colors"
            >
              Log in
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#F0E4D8] bg-white">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-14 pb-9 flex flex-wrap gap-12 justify-between">
          <div className="flex-1 basis-[280px] flex flex-col gap-3.5 max-w-[360px]">
            <img src="/fendol-logo.png" alt="Fendol Fish" className="h-10 w-auto self-start" />
            <p className="m-0 text-[14px] leading-[1.6] text-[#5C5C5C]">
              Fish farming and distribution: fresh fish and processed fish products.
            </p>
          </div>
          <div className="flex flex-wrap gap-14">
            <div className="flex flex-col gap-2.5 text-[14px]">
              <b className="text-[13px] tracking-[0.06em] uppercase text-[#5C5C5C]">Programme</b>
              <a href="#how" className="text-[#1F1F1F] hover:text-[#A15A20] min-h-[32px] inline-flex items-center">
                How it works
              </a>
              <a href="#commission" className="text-[#1F1F1F] hover:text-[#A15A20] min-h-[32px] inline-flex items-center">
                Commission
              </a>
              <a href="#faqs" className="text-[#1F1F1F] hover:text-[#A15A20] min-h-[32px] inline-flex items-center">
                FAQs
              </a>
              <Link href="/register" className="text-[#1F1F1F] hover:text-[#A15A20] min-h-[32px] inline-flex items-center">
                Become an agent
              </Link>
            </div>
            <div className="flex flex-col gap-2.5 text-[14px] text-[#3A3A3A]">
              <b className="text-[13px] tracking-[0.06em] uppercase text-[#5C5C5C]">Policies</b>
              <span>Refer &amp; Earn Terms &amp; Conditions</span>
              <span>Privacy Policy</span>
              <span>Commission &amp; Payout Policy</span>
              <span>Shop on fendolfish.com</span>
            </div>
            <div className="flex flex-col gap-2.5 text-[14px] text-[#3A3A3A]">
              <b className="text-[13px] tracking-[0.06em] uppercase text-[#5C5C5C]">Contact</b>
              <span>support@fendolfish.com</span>
              <span>+234 800 FENDOL</span>
              <span>Lagos, Nigeria</span>
              <span>Mon–Sat · 08:00–18:00 WAT</span>
            </div>
          </div>
        </div>
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-[18px] pb-[30px] border-t border-[#F0F1F3] flex flex-wrap justify-between gap-3 text-[13px] text-[#5C5C5C]">
          <span>© 2026 FENDOL. All rights reserved.</span>
          <span className="font-semibold text-[#84481A]">FENDOL Refer &amp; Earn · Agent Portal</span>
        </div>
      </footer>
    </div>
  )
}

import { NextRequest, NextResponse } from 'next/server'
import { readPortalState, writePortalState, type NotificationPrefs } from '@/lib/server/store'

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'FA'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export async function GET() {
  const state = readPortalState()
  return NextResponse.json({
    agent: state.agent,
    payoutAccount: state.payoutAccount,
    acctHistory: state.acctHistory,
    phoneVerified: state.phoneVerified,
    sessions: state.sessions,
    secLog: state.secLog,
    prefs: state.prefs,
  })
}

export async function PATCH(request: NextRequest) {
  const state = readPortalState()
  const body = (await request.json().catch(() => ({}))) as {
    action?:
      | 'update_profile'
      | 'update_payout'
      | 'verify_phone'
      | 'sign_out_device'
      | 'sign_out_others'
      | 'log_password_change'
      | 'update_prefs'
    fullname?: string
    email?: string
    phoneNumber?: string
    bankName?: string
    accountName?: string
    accountNumber?: string
    deviceId?: string
    prefs?: NotificationPrefs
  }

  switch (body.action) {
    case 'update_profile': {
      const nextName = (body.fullname || state.agent.fullname).trim()
      state.agent = {
        ...state.agent,
        fullname: nextName,
        firstName: nextName.split(/\s+/)[0] || state.agent.firstName,
        initials: initialsFromName(nextName),
        email: (body.email || state.agent.email).trim(),
        phoneNumber: (body.phoneNumber || state.agent.phoneNumber).trim(),
      }
      break
    }

    case 'update_payout': {
      if (!body.bankName || !body.accountNumber || !/^\d{10}$/.test(body.accountNumber)) {
        return NextResponse.json(
          { error: 'Valid bank name and 10-digit account number are required.' },
          { status: 400 }
        )
      }
      const masked = `••••••${body.accountNumber.slice(-4)}`
      state.payoutAccount = {
        bankName: body.bankName,
        accountName: (body.accountName || state.agent.fullname).trim(),
        accountNumberMasked: masked,
        status: 'Pending verification',
      }
      state.acctHistory.unshift({
        t: `Changed payout account to ${body.bankName} (${masked})`,
        when: 'Just now',
      })
      state.secLog.unshift({
        t: 'Payout bank account updated',
        when: 'Just now',
        ref: `SEC-${Math.floor(9450 + Math.random() * 500)}`,
      })
      break
    }

    case 'verify_phone': {
      state.phoneVerified = true
      state.secLog.unshift({
        t: 'Phone number verified',
        when: 'Just now',
        ref: `SEC-${Math.floor(9450 + Math.random() * 500)}`,
      })
      break
    }

    case 'sign_out_device': {
      if (body.deviceId) {
        state.sessions = state.sessions.filter((s) => s.id !== body.deviceId || s.current)
      }
      break
    }

    case 'sign_out_others': {
      state.sessions = state.sessions.filter((s) => s.current)
      state.secLog.unshift({
        t: 'Signed out of all other devices',
        when: 'Just now',
        ref: `SEC-${Math.floor(9450 + Math.random() * 500)}`,
      })
      break
    }

    case 'log_password_change': {
      state.secLog.unshift({
        t: 'Password changed',
        when: 'Just now',
        ref: `SEC-${Math.floor(9450 + Math.random() * 500)}`,
      })
      break
    }

    case 'update_prefs': {
      if (body.prefs) {
        state.prefs = body.prefs
      }
      break
    }

    default:
      return NextResponse.json({ error: 'Unknown settings action.' }, { status: 400 })
  }

  writePortalState(state)
  return NextResponse.json({
    agent: state.agent,
    payoutAccount: state.payoutAccount,
    acctHistory: state.acctHistory,
    phoneVerified: state.phoneVerified,
    sessions: state.sessions,
    secLog: state.secLog,
    prefs: state.prefs,
  })
}

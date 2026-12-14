import type { VerifyOtpResponse } from './types'

const FLOW_KEY = 'fendol.auth.flow'
const isBrowser = () => typeof window !== 'undefined'

export interface RegisterDraft {
  fullname: string
  email: string
  phoneNumber: string
}

export type AuthFlowState =
  | {
      step: 'register'
      draft: RegisterDraft
      updatedAt: number
    }
  | {
      step: 'verify_otp'
      email: string
      updatedAt: number
    }
  | {
      step: 'verified'
      email: string
      result: VerifyOtpResponse
      updatedAt: number
    }

export function getAuthFlow(): AuthFlowState | null {
  if (!isBrowser()) return null
  const raw = window.localStorage.getItem(FLOW_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as AuthFlowState
    if (!parsed || typeof parsed !== 'object' || !('step' in parsed)) return null
    return parsed
  } catch {
    return null
  }
}

export function saveRegisterDraft(draft: RegisterDraft): void {
  if (!isBrowser()) return
  const state: AuthFlowState = {
    step: 'register',
    draft,
    updatedAt: Date.now(),
  }
  window.localStorage.setItem(FLOW_KEY, JSON.stringify(state))
}

export function savePendingOtpVerification(email: string): void {
  if (!isBrowser()) return
  const state: AuthFlowState = {
    step: 'verify_otp',
    email,
    updatedAt: Date.now(),
  }
  window.localStorage.setItem(FLOW_KEY, JSON.stringify(state))
}

export function saveVerifiedAccount(email: string, result: VerifyOtpResponse): void {
  if (!isBrowser()) return
  const state: AuthFlowState = {
    step: 'verified',
    email,
    result,
    updatedAt: Date.now(),
  }
  window.localStorage.setItem(FLOW_KEY, JSON.stringify(state))
}

export function clearAuthFlow(): void {
  if (!isBrowser()) return
  window.localStorage.removeItem(FLOW_KEY)
}

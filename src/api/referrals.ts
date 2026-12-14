import { apiRequest } from './client'
import type { ValidateReferralResponse } from './types'

export function validateReferralCode(
  referralCode: string,
  signal?: AbortSignal
): Promise<ValidateReferralResponse> {
  return apiRequest<ValidateReferralResponse>(
    `/api/referrals/validate/${encodeURIComponent(referralCode.trim())}`,
    { method: 'GET', signal }
  )
}

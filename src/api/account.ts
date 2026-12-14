import { apiRequest } from './client'
import type {
  ChangePasswordRequest,
  GetBankDetailsResponse,
  MessageResponse,
  UpdateBankDetailsRequest,
  UpdateBankDetailsResponse,
} from './types'

export function changePassword(payload: ChangePasswordRequest): Promise<MessageResponse> {
  return apiRequest<MessageResponse>('/api/account/change-password', {
    method: 'POST',
    body: payload,
    auth: true,
  })
}

export function getBankDetails(signal?: AbortSignal): Promise<GetBankDetailsResponse> {
  return apiRequest<GetBankDetailsResponse>('/api/account/bank-details', {
    method: 'GET',
    auth: true,
    signal,
  })
}

export function updateBankDetails(payload: UpdateBankDetailsRequest): Promise<UpdateBankDetailsResponse> {
  return apiRequest<UpdateBankDetailsResponse>('/api/account/bank-details', {
    method: 'POST',
    body: payload,
    auth: true,
  })
}

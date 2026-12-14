import { apiRequest, clearAuthSession, getStoredAuthSession, saveAuthSession } from './client'
import type {
  ForgotPasswordRequest,
  LoginRequest,
  LoginResponse,
  MessageResponse,
  RefreshTokenRequest,
  RefreshTokenResponse,
  RegisterRequest,
  RegisterResponse,
  ResendOtpRequest,
  ResetPasswordRequest,
  VerifyOtpRequest,
  VerifyOtpResponse,
} from './types'

export function registerAgent(payload: RegisterRequest): Promise<RegisterResponse> {
  return apiRequest<RegisterResponse>('/api/auth/register', {
    method: 'POST',
    body: payload,
  })
}

export function verifyEmailOtp(payload: VerifyOtpRequest): Promise<VerifyOtpResponse> {
  return apiRequest<VerifyOtpResponse>('/api/auth/verify-otp', {
    method: 'POST',
    body: payload,
  })
}

export function resendEmailOtp(payload: ResendOtpRequest): Promise<MessageResponse> {
  return apiRequest<MessageResponse>('/api/auth/resend-otp', {
    method: 'POST',
    body: payload,
  })
}

export function forgotPassword(payload: ForgotPasswordRequest): Promise<MessageResponse> {
  return apiRequest<MessageResponse>('/api/auth/forgot-password', {
    method: 'POST',
    body: payload,
  })
}

export function resetPassword(resetToken: string, payload: ResetPasswordRequest): Promise<MessageResponse> {
  return apiRequest<MessageResponse>(`/api/auth/reset-password/${encodeURIComponent(resetToken)}`, {
    method: 'POST',
    body: payload,
  })
}

export async function login(payload: LoginRequest): Promise<LoginResponse> {
  const res = await apiRequest<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: payload,
  })
  saveAuthSession({
    accessToken: res.accessToken,
    refreshToken: res.refreshToken,
    refreshTokenExpiresAt: res.refreshTokenExpiresAt,
    agent: res.agent,
  })
  return res
}

export async function refreshToken(payload?: RefreshTokenRequest): Promise<RefreshTokenResponse> {
  const current = getStoredAuthSession()
  const token = payload?.refreshToken ?? current?.refreshToken ?? ''
  const res = await apiRequest<RefreshTokenResponse>('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken: token },
  })
  saveAuthSession({
    accessToken: res.accessToken,
    refreshToken: res.refreshToken,
    refreshTokenExpiresAt: res.refreshTokenExpiresAt,
    agent: current?.agent ?? null,
  })
  return res
}

export function logout(): void {
  clearAuthSession()
}

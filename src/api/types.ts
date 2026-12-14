// Fendol Referral API types — matches the Postman collection contract.

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'AGENT_EXISTS'
  | 'INVALID_OTP'
  | 'OTP_EXPIRED'
  | 'MAX_ATTEMPTS_EXCEEDED'
  | 'ALREADY_VERIFIED'
  | 'INVALID_TOKEN'
  | 'TOKEN_EXPIRED'
  | 'INVALID_CREDENTIALS'
  | 'INVALID_REFRESH_TOKEN'
  | 'INVALID_PASSWORD'
  | 'NO_TOKEN'
  | 'NOT_FOUND'
  | 'TOO_MANY_REQUESTS'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR'

export interface ValidationDetail {
  field: string
  message: string
}

export interface ApiErrorResponse {
  error: string
  code?: ApiErrorCode | string
  details?: ValidationDetail[]
}

// ------------------------------------------------------------------ System

export interface HealthResponse {
  status: string
  timestamp: string
}

// ------------------------------------------------------------------ Auth

export interface RegisterRequest {
  fullname: string
  email: string
  phoneNumber: string
  password: string
}

export interface RegisterResponse {
  message: string
  email: string
}

export interface VerifyOtpRequest {
  email: string
  otp: string
}

export interface VerifyOtpResponse {
  message: string
  agentId: string
  referralCode: string
  referralLink: string
}

export interface ResendOtpRequest {
  email: string
}

export interface MessageResponse {
  message: string
}

export interface ForgotPasswordRequest {
  email: string
}

export interface ResetPasswordRequest {
  otp: string
  newPassword: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface AuthAgent {
  agentId: string
  fullname: string
  email: string
  phoneNumber: string
  referralCode: string
  referralLink: string
}

export interface TokenPayload {
  accessToken: string
  tokenType: string
  expiresIn: number
  refreshToken: string
  refreshTokenExpiresAt: string
}

export interface LoginResponse extends TokenPayload {
  message: string
  agent: AuthAgent
}

export interface RefreshTokenRequest {
  refreshToken: string
}

export interface RefreshTokenResponse extends TokenPayload {
  message: string
}

// ------------------------------------------------------------------ Account

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}

export interface BankDetails {
  bankName: string | null
  accountName: string | null
  accountNumber: string | null
}

export interface UpdateBankDetailsRequest {
  password: string
  bankName: string
  accountName: string
  accountNumber: string
}

export interface GetBankDetailsResponse {
  bankDetails: BankDetails
}

export interface UpdateBankDetailsResponse {
  message: string
  bankDetails: {
    bankName: string
    accountName: string
    accountNumber: string
  }
}

// ------------------------------------------------------------------ Agents (dev)

export interface AgentListItem {
  id: number
  fullname: string
  email: string
  phoneNumber: string
  isVerified: boolean
}

export interface CreateAgentRequest {
  fullname: string
  email: string
  phoneNumber: string
  password: string
}

export interface CreateAgentResponse {
  id: number
  fullname: string
  email: string
  phoneNumber: string
}

// ------------------------------------------------------------------ Referrals

export interface ValidateReferralResponse {
  valid: boolean
  referralCode?: string
  agentName?: string
}

export interface CommissionSettingRow {
  id: number
  purchaseNumber?: number
  rate: number
  isSubsequent?: boolean
  updatedBy?: string | null
  updatedAt?: string
}

export interface CommissionSettingsResponse {
  settings?: CommissionSettingRow[]
  data?: CommissionSettingRow[]
  rows?: CommissionSettingRow[]
  nextPurchase?: number | null
  canAdd?: boolean
}

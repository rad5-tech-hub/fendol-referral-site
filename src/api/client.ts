import type { ApiErrorCode, ApiErrorResponse, AuthAgent, RefreshTokenResponse, ValidationDetail } from './types'

const STORAGE_KEYS = {
  accessToken: 'fendol.api.accessToken',
  refreshToken: 'fendol.api.refreshToken',
  refreshTokenExpiresAt: 'fendol.api.refreshTokenExpiresAt',
  agent: 'fendol.api.agent',
} as const

export const SESSION_COOKIE_NAME = 'fendol_session'

export interface StoredAuthSession {
  accessToken: string
  refreshToken: string
  refreshTokenExpiresAt: string
  agent: AuthAgent | null
}

const isBrowser = () => typeof window !== 'undefined'

const DEFAULT_API_BASE_URL =
  process.env.NODE_ENV === 'development'
    ? ''
    : 'https://57l1rs8m-3000.eun1.devtunnels.ms'

export const API_BASE_URL: string = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? DEFAULT_API_BASE_URL
).replace(/\/+$/, '')

export class ApiError extends Error {
  readonly status: number
  readonly code: ApiErrorCode | string
  readonly details?: ValidationDetail[]

  constructor(
    status: number,
    message: string,
    code: ApiErrorCode | string = 'UNKNOWN_ERROR',
    details?: ValidationDetail[]
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }

  fieldError(field: string): string | undefined {
    return this.details?.find((d) => d.field === field)?.message
  }
}

type AuthListener = (session: StoredAuthSession | null) => void
const authListeners = new Set<AuthListener>()

export function subscribeAuthSession(listener: AuthListener): () => void {
  authListeners.add(listener)
  return () => {
    authListeners.delete(listener)
  }
}

function notifyAuthListeners() {
  const current = getStoredAuthSession()
  for (const listener of authListeners) {
    listener(current)
  }
}

export function getStoredAuthSession(): StoredAuthSession | null {
  if (!isBrowser()) return null
  const accessToken = window.localStorage.getItem(STORAGE_KEYS.accessToken)
  const refreshToken = window.localStorage.getItem(STORAGE_KEYS.refreshToken)
  if (!accessToken && !refreshToken) return null

  const refreshTokenExpiresAt = window.localStorage.getItem(STORAGE_KEYS.refreshTokenExpiresAt) ?? ''
  let agent: AuthAgent | null = null
  const rawAgent = window.localStorage.getItem(STORAGE_KEYS.agent)
  if (rawAgent) {
    try {
      agent = JSON.parse(rawAgent) as AuthAgent
    } catch {
      agent = null
    }
  }

  return {
    accessToken: accessToken ?? '',
    refreshToken: refreshToken ?? '',
    refreshTokenExpiresAt,
    agent,
  }
}

export function saveAuthSession(session: StoredAuthSession, remember: boolean = true): void {
  if (!isBrowser()) return
  window.localStorage.setItem(STORAGE_KEYS.accessToken, session.accessToken)
  window.localStorage.setItem(STORAGE_KEYS.refreshToken, session.refreshToken)
  window.localStorage.setItem(STORAGE_KEYS.refreshTokenExpiresAt, session.refreshTokenExpiresAt)
  if (session.agent) {
    window.localStorage.setItem(STORAGE_KEYS.agent, JSON.stringify(session.agent))
  } else {
    window.localStorage.removeItem(STORAGE_KEYS.agent)
  }
  const maxAge = remember ? '; Max-Age=2592000' : ''
  document.cookie = `${SESSION_COOKIE_NAME}=1; Path=/; SameSite=Lax${maxAge}`
  notifyAuthListeners()
}

export function clearAuthSession(): void {
  if (!isBrowser()) return
  window.localStorage.removeItem(STORAGE_KEYS.accessToken)
  window.localStorage.removeItem(STORAGE_KEYS.refreshToken)
  window.localStorage.removeItem(STORAGE_KEYS.refreshTokenExpiresAt)
  window.localStorage.removeItem(STORAGE_KEYS.agent)
  document.cookie = `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`
  notifyAuthListeners()
}

let refreshInFlight: Promise<string | null> | null = null

async function performTokenRefresh(): Promise<string | null> {
  const existing = getStoredAuthSession()
  if (!existing?.refreshToken) return null

  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: existing.refreshToken }),
    })

    if (!res.ok) {
      clearAuthSession()
      return null
    }

    const data = (await res.json()) as RefreshTokenResponse
    saveAuthSession({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      refreshTokenExpiresAt: data.refreshTokenExpiresAt,
      agent: existing.agent,
    })
    return data.accessToken
  } catch {
    return null
  }
}

function refreshAccessTokenOnce(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = performTokenRefresh().finally(() => {
      refreshInFlight = null
    })
  }
  return refreshInFlight
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  auth?: boolean
  headers?: Record<string, string>
  signal?: AbortSignal
}

async function parseErrorResponse(res: Response): Promise<ApiError> {
  let payload: ApiErrorResponse | null = null
  try {
    payload = (await res.json()) as ApiErrorResponse
  } catch {
    payload = null
  }

  const message = payload?.error || res.statusText || `Request failed (${res.status})`
  const code = payload?.code || (res.status === 429 ? 'TOO_MANY_REQUESTS' : 'UNKNOWN_ERROR')
  return new ApiError(res.status, message, code, payload?.details)
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = false, headers = {}, signal } = options
  const url = `${API_BASE_URL}${path}`

  const buildHeaders = (overrideToken?: string): Record<string, string> => {
    const next: Record<string, string> = { ...headers }
    if (body !== undefined && !next['Content-Type']) {
      next['Content-Type'] = 'application/json'
    }
    if (auth) {
      const token = overrideToken ?? getStoredAuthSession()?.accessToken
      if (token) {
        next.Authorization = `Bearer ${token}`
      }
    }
    return next
  }

  let res: Response
  try {
    res = await fetch(url, {
      method,
      headers: buildHeaders(),
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new ApiError(
      0,
      'Unable to reach the Fendol API server. Check that it is running.',
      'NETWORK_ERROR'
    )
  }

  if (res.status === 401 && auth && getStoredAuthSession()?.refreshToken) {
    const newToken = await refreshAccessTokenOnce()
    if (newToken) {
      res = await fetch(url, {
        method,
        headers: buildHeaders(newToken),
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal,
      })
    }
  }

  if (!res.ok) {
    throw await parseErrorResponse(res)
  }

  if (res.status === 204) {
    return undefined as T
  }

  return (await res.json()) as T
}

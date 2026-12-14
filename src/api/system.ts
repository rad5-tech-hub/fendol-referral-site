import { apiRequest } from './client'
import type { HealthResponse } from './types'

export function checkHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return apiRequest<HealthResponse>('/health', { signal })
}

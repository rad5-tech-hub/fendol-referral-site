import { apiRequest } from './client'
import type { AgentListItem, CreateAgentRequest, CreateAgentResponse } from './types'

export function listAgents(signal?: AbortSignal): Promise<AgentListItem[]> {
  return apiRequest<AgentListItem[]>('/api/agents', {
    method: 'GET',
    signal,
  })
}

export function createAgent(payload: CreateAgentRequest): Promise<CreateAgentResponse> {
  return apiRequest<CreateAgentResponse>('/api/agents', {
    method: 'POST',
    body: payload,
  })
}

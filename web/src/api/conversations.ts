import { request } from './http'
import type { Conversation, Message, ReportedConversation } from '@/types/conversation'

export const createConversation = () => request<Conversation>('/conversations', { method: 'POST' })

export const getConversations = (status?: Conversation['status']) => {
  const qs = status ? `?status=${encodeURIComponent(status)}` : ''
  return request<Conversation[]>(`/conversations${qs}`)
}

export const getWaitingConversation = () => getConversations('WAITING')

export const getConversation = (id: number) => request<Conversation>(`/conversations/${id}`)

export const acceptConversation = (id: number) =>
  request<Conversation>(`/conversations/${id}/accept`, { method: 'PATCH' })

export const closeConversation = (id: number) =>
  request<Conversation>(`/conversations/${id}/close`, { method: 'PATCH' })

export const reportConversation = (id: number, reason: string) =>
  request<Pick<Conversation, 'id' | 'status' | 'reportedAt' | 'reportReason'>>(
    `/conversations/${id}/report`,
    {
      method: 'POST',
      body: JSON.stringify({ reason }),
    },
  )

export const getReportedConversations = () =>
  request<ReportedConversation[]>('/conversations/reports')

export const getMessages = (conversationId: number, afterId?: number) => {
  const qs = afterId ? `?afterId=${afterId}` : ''
  return request<Message[]>(`/conversations/${conversationId}/messages${qs}`)
}

export const sendMessage = (conversationId: number, body: string) =>
  request<Message>(`/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  })

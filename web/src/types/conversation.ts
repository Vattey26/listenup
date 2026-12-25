import type { User } from './user'

export interface ConversationParticipant {
  id: number
  username: string
}

export interface Conversation {
  id: number
  status: 'WAITING' | 'ACTIVE' | 'CLOSED'
  memberId: number
  volunteerId: number | null
  createdAt: string
  closedAt: string | null
  member?: ConversationParticipant
  volunteer?: ConversationParticipant | null
}

export interface Message {
  id: number
  conversationId: number
  senderId: number
  body: string
  sentAt: string
  sender?: {
    id: number
    username: string
    role: User['role']
  }
}

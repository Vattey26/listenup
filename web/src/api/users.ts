import { request } from './http'
import type { User } from '../types/user'

export interface UserQuery {
  role?: User['role']
  approved?: boolean
  active?: boolean
}

export const getUsers = (query: UserQuery = {}) => {
  const params = new URLSearchParams()
  if (query.role) params.set('role', query.role)
  if (query.approved !== undefined) params.set('approved', String(query.approved))
  if (query.active !== undefined) params.set('active', String(query.active))
  const qs = params.toString()
  return request<User[]>(`/users${qs ? `?${qs}` : ''}`)
}

export const approveVolunteer = (id: number) =>
  request<User>(`/users/${id}/approve`, { method: 'PATCH' })

export const updateUserStatus = (id: number, active: boolean) =>
  request<User>(`/users/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ active }),
  })

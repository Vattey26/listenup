import { request } from './http'
import type { Helpline, HelplineInput } from '../types/helplines'

export const getHelplines = () => request<Helpline[]>('/helplines')

export const getManageHelplines = () => request<Helpline[]>('/helplines/manage')

export const createHelpline = (data: HelplineInput) =>
  request<Helpline>('/helplines', {
    method: 'POST',
    body: JSON.stringify(data),
  })

export const updateHelpline = (id: number, data: Partial<HelplineInput>) =>
  request<Helpline>(`/helplines/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })

export const deleteHelpline = (id: number) =>
  request<void>(`/helplines/${id}`, { method: 'DELETE' })

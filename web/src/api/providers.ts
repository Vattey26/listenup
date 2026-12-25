import { request } from './http'
import type {
  PaginatedProviders,
  Provider,
  ProviderFilters,
  ProviderInput,
} from '../types/provider'

export interface ProviderQuery {
  search?: string
  province?: string
  language?: string
  type?: Provider['type']
  free?: boolean
  delivery?: Provider['delivery']
  page?: number
  limit?: number
}

export const getProviders = (query: ProviderQuery = {}) => {
  const params = new URLSearchParams()
  if (query.search) params.set('search', query.search)
  if (query.province) params.set('province', query.province)
  if (query.language) params.set('language', query.language)
  if (query.type) params.set('type', query.type)
  if (query.free !== undefined) params.set('free', String(query.free))
  if (query.delivery) params.set('delivery', query.delivery)
  if (query.page !== undefined) params.set('page', String(query.page))
  if (query.limit !== undefined) params.set('limit', String(query.limit))
  const qs = params.toString()
  return request<PaginatedProviders>(`/providers${qs ? `?${qs}` : ''}`)
}

export const getProviderFilters = () => request<ProviderFilters>('/providers/filters')

export const getManageProviders = () => request<Provider[]>('/providers/manage')

export const getProvider = (id: number) => request<Provider>(`/providers/${id}`)

export const createProvider = (data: ProviderInput) =>
  request<Provider>('/providers', {
    method: 'POST',
    body: JSON.stringify(data),
  })

export const updateProvider = (id: number, data: Partial<ProviderInput>) =>
  request<Provider>(`/providers/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })

export const deleteProvider = (id: number) =>
  request<void>(`/providers/${id}`, { method: 'DELETE' })

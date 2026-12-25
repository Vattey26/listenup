export interface Provider {
  id: number
  name: string
  type: 'THERAPIST' | 'CLINIC' | 'NGO'
  province: string
  languages: string[]
  contact: string
  priceFrom: number
  priceTo: number
  delivery: 'ONLINE' | 'IN_PERSON' | 'BOTH'
  verified: boolean
}

export interface PaginatedProviders {
  data: Provider[]
  page: number
  limit: number
  total: number
}

export interface ProviderFilters {
  provinces: string[]
  languages: string[]
}

export type ProviderInput = Omit<Provider, 'id'>

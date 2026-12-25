import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PaginatedProviders, Provider, ProviderFilters } from '../types/provider'
import type { ProviderQuery } from '../api/providers'
import { useProvidersStore } from './providers'

const { getProviderFilters, getProviders } = vi.hoisted(() => ({
  getProviderFilters: vi.fn<() => Promise<ProviderFilters>>(),
  getProviders: vi.fn<(query: ProviderQuery) => Promise<PaginatedProviders>>(),
}))

vi.mock('../api/providers', () => ({
  getProviderFilters,
  getProviders,
}))

describe('providers store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    getProviders.mockReset()
    getProviderFilters.mockReset()
  })

  it('keeps the newest results when overlapping filter requests finish out of order', async () => {
    let resolveOlder!: (value: PaginatedProviders) => void
    let resolveNewer!: (value: PaginatedProviders) => void
    getProviders
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveOlder = resolve
        }),
      )
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveNewer = resolve
        }),
      )

    const store = useProvidersStore()
    const olderLoad = store.load()
    const newerLoad = store.load()

    const makeProvider = (id: number): Provider => ({
      id,
      name: `Provider ${id}`,
      type: 'CLINIC',
      province: 'Phnom Penh',
      languages: ['Khmer'],
      contact: 'Example',
      priceFrom: 0,
      priceTo: 0,
      delivery: 'BOTH',
      verified: true,
    })
    resolveNewer({ data: [makeProvider(2)], page: 1, limit: 10, total: 1 })
    await newerLoad
    resolveOlder({ data: [makeProvider(1)], page: 1, limit: 10, total: 1 })
    await olderLoad

    expect(store.items.map((provider) => provider.id)).toEqual([2])
    expect(store.loading).toBe(false)
  })

  it('shows filter option loading errors instead of silently hiding them', async () => {
    getProviderFilters.mockRejectedValue(new Error('Filters unavailable'))
    const store = useProvidersStore()

    await store.loadFilters()

    expect(store.filtersError).toBe('Filters unavailable')
  })
})

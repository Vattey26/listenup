import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type { Provider } from '../types/provider'
import { getProviderFilters, getProviders as fetchProviders } from '../api/providers'

export const useProvidersStore = defineStore('provider', () => {
  const items = ref<Provider[]>([])
  const provinces = ref<string[]>([])
  const languages = ref<string[]>([])
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const filtersError = ref<string | null>(null)

  const search = ref('')
  const province = ref('')
  const language = ref('')
  const type = ref<'' | Provider['type']>('')
  const delivery = ref<'' | Provider['delivery']>('')
  const freeOnly = ref(false)
  let latestLoad = 0

  const totalPages = computed(() => Math.max(1, Math.ceil(total.value / limit.value)))
  const hasFilters = computed(() =>
    Boolean(
      search.value.trim() ||
      province.value ||
      language.value ||
      type.value ||
      delivery.value ||
      freeOnly.value,
    ),
  )

  async function loadFilters() {
    filtersError.value = null
    try {
      const filters = await getProviderFilters()
      provinces.value = filters.provinces
      languages.value = filters.languages
    } catch (e) {
      filtersError.value = e instanceof Error ? e.message : 'Could not load filter options'
    }
  }

  async function load() {
    const requestId = ++latestLoad
    loading.value = true
    error.value = null
    try {
      const res = await fetchProviders({
        search: search.value.trim() || undefined,
        province: province.value || undefined,
        language: language.value || undefined,
        type: type.value || undefined,
        delivery: delivery.value || undefined,
        free: freeOnly.value ? true : undefined,
        page: page.value,
        limit: limit.value,
      })
      if (requestId !== latestLoad) return
      items.value = res.data
      total.value = res.total
      page.value = res.page
      limit.value = res.limit

      if (provinces.value.length === 0) {
        provinces.value = [...new Set(res.data.map((p) => p.province))].sort()
      }
      if (languages.value.length === 0) {
        languages.value = [...new Set(res.data.flatMap((p) => p.languages))].sort()
      }
    } catch (e) {
      if (requestId === latestLoad) {
        error.value = e instanceof Error ? e.message : 'Something went wrong'
      }
    } finally {
      if (requestId === latestLoad) loading.value = false
    }
  }

  function resetFilters() {
    search.value = ''
    province.value = ''
    language.value = ''
    type.value = ''
    delivery.value = ''
    freeOnly.value = false
    page.value = 1
  }

  function setPage(nextPage: number) {
    const clamped = Math.min(Math.max(1, nextPage), totalPages.value)
    if (clamped !== page.value) {
      page.value = clamped
      void load()
    }
  }

  return {
    items,
    provinces,
    languages,
    total,
    page,
    limit,
    totalPages,
    hasFilters,
    loading,
    error,
    filtersError,
    search,
    province,
    language,
    type,
    delivery,
    freeOnly,
    loadFilters,
    load,
    resetFilters,
    setPage,
  }
})

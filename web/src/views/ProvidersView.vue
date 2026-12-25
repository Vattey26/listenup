<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { RouterLink, useRoute } from 'vue-router'
import { useProvidersStore } from '../stores/providers'
import type { Provider } from '../types/provider'

const store = useProvidersStore()
const route = useRoute()
const {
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
  search,
  province,
  language,
  type,
  delivery,
  freeOnly,
} = storeToRefs(store)

let searchTimer: number | undefined
let ready = false
let syncingQuery = false

function formatDelivery(value: Provider['delivery']): string {
  switch (value) {
    case 'ONLINE':
      return 'Online'
    case 'IN_PERSON':
      return 'In person'
    default:
      return 'Online & in person'
  }
}

function applyRouteQuery() {
  freeOnly.value = route.query.free === '1' || route.query.free === 'true'
  province.value = typeof route.query.province === 'string' ? route.query.province : ''
  language.value = typeof route.query.language === 'string' ? route.query.language : ''
  type.value =
    route.query.type === 'THERAPIST' || route.query.type === 'CLINIC' || route.query.type === 'NGO'
      ? route.query.type
      : ''
  delivery.value =
    route.query.delivery === 'ONLINE' ||
    route.query.delivery === 'IN_PERSON' ||
    route.query.delivery === 'BOTH'
      ? route.query.delivery
      : ''
}

function onClear() {
  store.resetFilters()
  void store.load()
}

watch(
  () => route.query,
  async () => {
    if (!ready) return
    syncingQuery = true
    store.resetFilters()
    applyRouteQuery()
    await nextTick()
    syncingQuery = false
    void store.load()
  },
)

watch([province, language, type, delivery, freeOnly], () => {
  if (!ready || syncingQuery) return
  page.value = 1
  void store.load()
})

watch(search, () => {
  if (!ready || syncingQuery) return
  if (searchTimer !== undefined) window.clearTimeout(searchTimer)
  searchTimer = window.setTimeout(() => {
    page.value = 1
    void store.load()
  }, 250)
})

onMounted(async () => {
  applyRouteQuery()
  await Promise.all([store.loadFilters(), store.load()])
  ready = true
})

onBeforeUnmount(() => {
  if (searchTimer !== undefined) window.clearTimeout(searchTimer)
})
</script>

<template>
  <div class="w page">
    <h1 style="margin-bottom: 24px">Find support</h1>
    <div class="pv">
      <aside class="side" aria-label="Filters">
        <p v-if="store.filtersError" class="err" role="alert">
          {{ store.filtersError }}
          <button type="button" class="btn o s" @click="store.loadFilters()">
            Retry filter options
          </button>
        </p>
        <div>
          <label for="search">Search by name</label>
          <input id="search" v-model="search" type="search" placeholder="e.g. Clinic" />
        </div>
        <div>
          <label for="province">Province</label>
          <select id="province" v-model="province">
            <option value="">Any province</option>
            <option v-for="p in provinces" :key="p" :value="p">{{ p }}</option>
          </select>
        </div>
        <div>
          <label for="language">Language</label>
          <select id="language" v-model="language">
            <option value="">Any language</option>
            <option v-for="l in languages" :key="l" :value="l">{{ l }}</option>
          </select>
        </div>
        <div>
          <label for="type">Type</label>
          <select id="type" v-model="type">
            <option value="">All types</option>
            <option value="THERAPIST">Therapist</option>
            <option value="CLINIC">Clinic</option>
            <option value="NGO">NGO</option>
          </select>
        </div>
        <div>
          <label for="delivery">Session format</label>
          <select id="delivery" v-model="delivery">
            <option value="">Online or in person</option>
            <option value="ONLINE">Online</option>
            <option value="IN_PERSON">In person</option>
          </select>
        </div>
        <label class="chk"><input v-model="freeOnly" type="checkbox" /> Free only</label>
        <button v-if="hasFilters" type="button" class="btn o s" @click="onClear">
          Clear filters
        </button>
      </aside>

      <div>
        <p v-if="!loading && !error" class="res-meta">
          Showing {{ items.length }} of {{ total }} verified provider{{ total === 1 ? '' : 's' }}
          <span v-if="totalPages > 1">
            (page {{ page }} of {{ totalPages }}, {{ limit }} per page)</span
          >
        </p>

        <p v-if="loading" class="stt">Loading providers...</p>
        <div v-else-if="error" class="stt" role="alert">
          <p>{{ error }}</p>
          <button type="button" class="btn s" @click="store.load()">Try again</button>
        </div>
        <div v-else-if="items.length === 0" class="stt">
          <p>No providers match your filters.</p>
          <button v-if="hasFilters" type="button" class="btn o s" @click="onClear">
            Clear filters
          </button>
        </div>
        <template v-else>
          <ul class="list">
            <li v-for="p in items" :key="p.id" class="cd">
              <span class="bd">Verified</span>
              <h3 style="margin-top: 12px">
                <RouterLink :to="`/providers/${p.id}`">{{ p.name }}</RouterLink>
              </h3>
              <p>{{ p.type }}, {{ p.province }}. {{ p.languages.join(', ') }}.</p>
              <p>{{ formatDelivery(p.delivery) }}</p>
              <p>
                <b>{{ p.priceTo === 0 ? 'Free' : '$' + p.priceFrom + ' to $' + p.priceTo }}</b>
              </p>
            </li>
          </ul>

          <nav v-if="totalPages > 1" class="pg" aria-label="Pagination">
            <button
              type="button"
              class="btn o s"
              :disabled="page <= 1"
              @click="store.setPage(page - 1)"
            >
              Previous
            </button>
            <span>Page {{ page }} of {{ totalPages }}</span>
            <button
              type="button"
              class="btn o s"
              :disabled="page >= totalPages"
              @click="store.setPage(page + 1)"
            >
              Next
            </button>
          </nav>
        </template>
      </div>
    </div>
  </div>
</template>

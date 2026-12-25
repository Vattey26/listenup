<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { getReportedConversations } from '../api/conversations'
import {
  createHelpline,
  deleteHelpline,
  getManageHelplines,
  updateHelpline,
} from '../api/helplines'
import {
  createProvider,
  deleteProvider,
  getManageProviders,
  updateProvider,
} from '../api/providers'
import { approveVolunteer, getUsers, updateUserStatus } from '../api/users'
import { useAuthStore } from '../stores/auth'
import type { Helpline } from '../types/helplines'
import type { Provider } from '../types/provider'
import type { User } from '../types/user'
import type { ReportedConversation } from '../types/conversation'

type Tab = 'users' | 'providers' | 'helplines' | 'reports'

const auth = useAuthStore()
const tab = ref<Tab>('users')
const loading = ref(false)
const error = ref<string | null>(null)
const actionError = ref<string | null>(null)
const actionSuccess = ref<string | null>(null)

const users = ref<User[]>([])
const pendingOnly = ref(false)
const providers = ref<Provider[]>([])
const helplines = ref<Helpline[]>([])
const reports = ref<ReportedConversation[]>([])

const visibleUsers = computed(() =>
  pendingOnly.value
    ? users.value.filter((u) => u.role === 'VOLUNTEER' && !u.approved)
    : users.value,
)

// Provider form state
const editingProviderId = ref<number | null>(null)
const providerForm = reactive({
  name: '',
  type: 'CLINIC' as Provider['type'],
  province: '',
  languages: 'Khmer, English',
  contact: '',
  priceFrom: 0,
  priceTo: 0,
  delivery: 'BOTH' as Provider['delivery'],
  verified: true,
})

// Helpline form state
const editingHelplineId = ref<number | null>(null)
const helplineForm = reactive({
  name: '',
  phone: '',
  hours: '',
  languages: 'Khmer',
  priority: 1,
  active: true,
  lastVerified: new Date().toISOString().slice(0, 10),
})

function clearNotice() {
  actionError.value = null
  actionSuccess.value = null
}

function parseLanguages(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
}

async function loadTab(target: Tab = tab.value) {
  loading.value = true
  error.value = null
  try {
    if (target === 'users') {
      users.value = await getUsers()
    } else if (target === 'providers') {
      providers.value = await getManageProviders()
    } else if (target === 'helplines') {
      helplines.value = await getManageHelplines()
    } else {
      reports.value = await getReportedConversations()
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Failed to load data'
  } finally {
    loading.value = false
  }
}

function switchTab(next: Tab) {
  tab.value = next
  clearNotice()
  void loadTab(next)
}

// --- Users ---
async function onApprove(user: User) {
  clearNotice()
  try {
    const updated = await approveVolunteer(user.id)
    users.value = users.value.map((u) => (u.id === updated.id ? updated : u))
    actionSuccess.value = `Approved volunteer ${updated.username}.`
  } catch (e) {
    actionError.value = e instanceof Error ? e.message : 'Could not approve volunteer'
  }
}

async function onToggleUserActive(user: User) {
  clearNotice()
  try {
    const updated = await updateUserStatus(user.id, !user.active)
    users.value = users.value.map((u) => (u.id === updated.id ? updated : u))
    actionSuccess.value = `${updated.username} is now ${updated.active ? 'active' : 'deactivated'}.`
  } catch (e) {
    actionError.value = e instanceof Error ? e.message : 'Could not update user status'
  }
}

// --- Providers ---
function resetProviderForm() {
  editingProviderId.value = null
  providerForm.name = ''
  providerForm.type = 'CLINIC'
  providerForm.province = ''
  providerForm.languages = 'Khmer, English'
  providerForm.contact = ''
  providerForm.priceFrom = 0
  providerForm.priceTo = 0
  providerForm.delivery = 'BOTH'
  providerForm.verified = true
}

function startEditProvider(p: Provider) {
  clearNotice()
  editingProviderId.value = p.id
  providerForm.name = p.name
  providerForm.type = p.type
  providerForm.province = p.province
  providerForm.languages = p.languages.join(', ')
  providerForm.contact = p.contact
  providerForm.priceFrom = p.priceFrom
  providerForm.priceTo = p.priceTo
  providerForm.delivery = p.delivery
  providerForm.verified = p.verified
}

async function onSaveProvider() {
  clearNotice()
  const payload = {
    name: providerForm.name.trim(),
    type: providerForm.type,
    province: providerForm.province.trim(),
    languages: parseLanguages(providerForm.languages),
    contact: providerForm.contact.trim(),
    priceFrom: Number(providerForm.priceFrom),
    priceTo: Number(providerForm.priceTo),
    delivery: providerForm.delivery,
    verified: providerForm.verified,
  }
  try {
    if (editingProviderId.value !== null) {
      const updated = await updateProvider(editingProviderId.value, payload)
      providers.value = providers.value.map((p) => (p.id === updated.id ? updated : p))
      actionSuccess.value = `Updated provider "${updated.name}".`
    } else {
      const created = await createProvider(payload)
      providers.value = [...providers.value, created]
      actionSuccess.value = `Added provider "${created.name}".`
    }
    resetProviderForm()
  } catch (e) {
    actionError.value = e instanceof Error ? e.message : 'Could not save provider'
  }
}

async function onToggleVerified(p: Provider) {
  clearNotice()
  try {
    const updated = await updateProvider(p.id, { verified: !p.verified })
    providers.value = providers.value.map((row) => (row.id === updated.id ? updated : row))
    actionSuccess.value = `${updated.name} marked ${updated.verified ? 'verified' : 'unverified'}.`
  } catch (e) {
    actionError.value = e instanceof Error ? e.message : 'Could not update provider'
  }
}

async function onDeleteProvider(p: Provider) {
  clearNotice()
  try {
    await deleteProvider(p.id)
    providers.value = providers.value.filter((row) => row.id !== p.id)
    if (editingProviderId.value === p.id) resetProviderForm()
    actionSuccess.value = `Deleted provider "${p.name}".`
  } catch (e) {
    actionError.value = e instanceof Error ? e.message : 'Could not delete provider'
  }
}

// --- Helplines ---
function resetHelplineForm() {
  editingHelplineId.value = null
  helplineForm.name = ''
  helplineForm.phone = ''
  helplineForm.hours = ''
  helplineForm.languages = 'Khmer'
  helplineForm.priority = 1
  helplineForm.active = true
  helplineForm.lastVerified = new Date().toISOString().slice(0, 10)
}

function startEditHelpline(h: Helpline) {
  clearNotice()
  editingHelplineId.value = h.id
  helplineForm.name = h.name
  helplineForm.phone = h.phone
  helplineForm.hours = h.hours
  helplineForm.languages = h.languages.join(', ')
  helplineForm.priority = h.priority
  helplineForm.active = h.active ?? true
  helplineForm.lastVerified = h.lastVerified.slice(0, 10)
}

async function onSaveHelpline() {
  clearNotice()
  const payload = {
    name: helplineForm.name.trim(),
    phone: helplineForm.phone.trim(),
    hours: helplineForm.hours.trim(),
    languages: parseLanguages(helplineForm.languages),
    priority: Number(helplineForm.priority),
    active: helplineForm.active,
    lastVerified: helplineForm.lastVerified,
  }
  try {
    if (editingHelplineId.value !== null) {
      const updated = await updateHelpline(editingHelplineId.value, payload)
      helplines.value = helplines.value.map((h) => (h.id === updated.id ? updated : h))
      actionSuccess.value = `Updated helpline "${updated.name}".`
    } else {
      const created = await createHelpline(payload)
      helplines.value = [...helplines.value, created].sort(
        (a, b) => a.priority - b.priority || a.id - b.id,
      )
      actionSuccess.value = `Added helpline "${created.name}".`
    }
    resetHelplineForm()
  } catch (e) {
    actionError.value = e instanceof Error ? e.message : 'Could not save helpline'
  }
}

async function onToggleHelplineActive(h: Helpline) {
  clearNotice()
  try {
    const updated = await updateHelpline(h.id, { active: !(h.active ?? true) })
    helplines.value = helplines.value.map((row) => (row.id === updated.id ? updated : row))
    actionSuccess.value = `${updated.name} is now ${updated.active ? 'active' : 'hidden'}.`
  } catch (e) {
    actionError.value = e instanceof Error ? e.message : 'Could not update helpline'
  }
}

async function onDeleteHelpline(h: Helpline) {
  clearNotice()
  try {
    await deleteHelpline(h.id)
    helplines.value = helplines.value.filter((row) => row.id !== h.id)
    if (editingHelplineId.value === h.id) resetHelplineForm()
    actionSuccess.value = `Deleted helpline "${h.name}".`
  } catch (e) {
    actionError.value = e instanceof Error ? e.message : 'Could not delete helpline'
  }
}

onMounted(() => {
  void loadTab('users')
})
</script>

<template>
  <div class="w page">
    <h1>Admin console</h1>
    <p class="res-meta">
      Approve volunteers, manage providers and helplines, and deactivate accounts. Admins cannot
      read chats.
    </p>

    <div class="tabs" role="tablist" aria-label="Admin sections">
      <button
        type="button"
        role="tab"
        class="tab"
        :class="{ active: tab === 'users' }"
        :aria-selected="tab === 'users'"
        @click="switchTab('users')"
      >
        Users &amp; volunteers
      </button>
      <button
        type="button"
        role="tab"
        class="tab"
        :class="{ active: tab === 'providers' }"
        :aria-selected="tab === 'providers'"
        @click="switchTab('providers')"
      >
        Providers
      </button>
      <button
        type="button"
        role="tab"
        class="tab"
        :class="{ active: tab === 'helplines' }"
        :aria-selected="tab === 'helplines'"
        @click="switchTab('helplines')"
      >
        Helplines
      </button>
      <button
        type="button"
        role="tab"
        class="tab"
        :class="{ active: tab === 'reports' }"
        :aria-selected="tab === 'reports'"
        @click="switchTab('reports')"
      >
        Reports
      </button>
    </div>

    <p v-if="actionError" class="err" role="alert" style="margin-bottom: 16px">{{ actionError }}</p>
    <p v-if="actionSuccess" class="note" role="status" style="margin-bottom: 16px">
      {{ actionSuccess }}
    </p>

    <p v-if="loading" class="stt">Loading...</p>
    <div v-else-if="error" class="stt" role="alert">
      <p>{{ error }}</p>
      <button type="button" class="btn s" @click="loadTab()">Try again</button>
    </div>

    <!-- Users tab -->
    <section v-else-if="tab === 'users'">
      <label class="chk" style="margin-bottom: 16px">
        <input v-model="pendingOnly" type="checkbox" /> Show pending volunteers only
      </label>

      <p v-if="visibleUsers.length === 0" class="stt">No matching users.</p>
      <ul v-else class="list stack" style="grid-template-columns: 1fr">
        <li v-for="u in visibleUsers" :key="u.id" class="cd adm-row">
          <div>
            <h3>{{ u.username }}</h3>
            <p style="margin: 6px 0">
              <span class="bd">{{ u.role }}</span>
              <span
                v-if="u.role === 'VOLUNTEER' && !u.approved"
                class="bd off"
                style="margin-left: 6px"
              >
                Pending approval
              </span>
              <span v-if="!u.active" class="bd warn" style="margin-left: 6px">Deactivated</span>
            </p>
          </div>
          <div class="adm-actions">
            <button
              v-if="u.role === 'VOLUNTEER' && !u.approved"
              type="button"
              class="btn s"
              @click="onApprove(u)"
            >
              Approve volunteer
            </button>
            <button
              v-if="u.id !== auth.user?.id"
              type="button"
              class="btn s"
              :class="u.active ? 'd' : 'o'"
              @click="onToggleUserActive(u)"
            >
              {{ u.active ? 'Deactivate' : 'Reactivate' }}
            </button>
          </div>
        </li>
      </ul>
    </section>

    <!-- Providers tab -->
    <section v-else-if="tab === 'providers'" class="stack">
      <form class="cd" @submit.prevent="onSaveProvider">
        <h2 style="font-size: 22px; margin-bottom: 16px">
          {{ editingProviderId !== null ? `Edit provider #${editingProviderId}` : 'Add provider' }}
        </h2>
        <div class="fld-grid">
          <div class="fld">
            <label for="p-name">Name</label>
            <input id="p-name" v-model="providerForm.name" required />
          </div>
          <div class="fld">
            <label for="p-type">Type</label>
            <select id="p-type" v-model="providerForm.type">
              <option value="THERAPIST">Therapist</option>
              <option value="CLINIC">Clinic</option>
              <option value="NGO">NGO</option>
            </select>
          </div>
          <div class="fld">
            <label for="p-province">Province</label>
            <input id="p-province" v-model="providerForm.province" required />
          </div>
          <div class="fld">
            <label for="p-langs">Languages (comma-separated)</label>
            <input id="p-langs" v-model="providerForm.languages" required />
          </div>
          <div class="fld">
            <label for="p-contact">Contact</label>
            <input id="p-contact" v-model="providerForm.contact" required />
          </div>
          <div class="fld">
            <label for="p-delivery">Delivery</label>
            <select id="p-delivery" v-model="providerForm.delivery">
              <option value="ONLINE">Online</option>
              <option value="IN_PERSON">In person</option>
              <option value="BOTH">Both</option>
            </select>
          </div>
          <div class="fld">
            <label for="p-from">Price from (USD)</label>
            <input
              id="p-from"
              v-model.number="providerForm.priceFrom"
              type="number"
              min="0"
              required
            />
          </div>
          <div class="fld">
            <label for="p-to">Price to (USD)</label>
            <input id="p-to" v-model.number="providerForm.priceTo" type="number" min="0" required />
          </div>
        </div>
        <label class="chk" style="margin: 8px 0 16px">
          <input v-model="providerForm.verified" type="checkbox" /> Verified (visible to visitors)
        </label>
        <div class="adm-actions">
          <button type="submit" class="btn s">
            {{ editingProviderId !== null ? 'Save changes' : 'Add provider' }}
          </button>
          <button
            v-if="editingProviderId !== null"
            type="button"
            class="btn o s"
            @click="resetProviderForm"
          >
            Cancel
          </button>
        </div>
      </form>

      <ul class="list stack" style="grid-template-columns: 1fr">
        <li v-for="p in providers" :key="p.id" class="cd adm-row">
          <div>
            <span class="bd" :class="{ off: !p.verified }">
              {{ p.verified ? 'Verified' : 'Unverified' }}
            </span>
            <h3 style="margin-top: 8px">{{ p.name }}</h3>
            <p>
              {{ p.type }}, {{ p.province }}, {{ p.delivery }}. {{ p.languages.join(', ') }}.
              <b>{{ p.priceTo === 0 ? 'Free' : '$' + p.priceFrom + ' to $' + p.priceTo }}</b>
            </p>
          </div>
          <div class="adm-actions">
            <button type="button" class="btn o s" @click="onToggleVerified(p)">
              {{ p.verified ? 'Unverify' : 'Verify' }}
            </button>
            <button type="button" class="btn o s" @click="startEditProvider(p)">Edit</button>
            <button type="button" class="btn d s" @click="onDeleteProvider(p)">Delete</button>
          </div>
        </li>
      </ul>
    </section>

    <section v-else-if="tab === 'reports'">
      <p class="note" style="margin-bottom: 16px">
        For privacy, admins see report details only and cannot read chat transcripts.
      </p>
      <p v-if="reports.length === 0" class="stt">There are no reported chats.</p>
      <ul v-else class="list stack" style="grid-template-columns: 1fr">
        <li v-for="report in reports" :key="report.id" class="cd">
          <div class="adm-row">
            <div>
              <span class="bd warn">{{ report.status }} · Reported</span>
              <h3 style="margin-top: 8px">Chat {{ report.id }}</h3>
              <p>
                Member {{ report.member.username }}
                <span v-if="report.volunteer"> · Volunteer {{ report.volunteer.username }}</span>
              </p>
              <p>Reported {{ new Date(report.reportedAt).toLocaleString() }}</p>
            </div>
          </div>
          <blockquote class="report-reason">{{ report.reportReason }}</blockquote>
        </li>
      </ul>
    </section>

    <!-- Helplines tab -->
    <section v-else class="stack">
      <form class="cd" @submit.prevent="onSaveHelpline">
        <h2 style="font-size: 22px; margin-bottom: 16px">
          {{ editingHelplineId !== null ? `Edit helpline #${editingHelplineId}` : 'Add helpline' }}
        </h2>
        <div class="fld-grid">
          <div class="fld">
            <label for="h-name">Name</label>
            <input id="h-name" v-model="helplineForm.name" required />
          </div>
          <div class="fld">
            <label for="h-phone">Phone</label>
            <input id="h-phone" v-model="helplineForm.phone" required />
          </div>
          <div class="fld">
            <label for="h-hours">Hours</label>
            <input id="h-hours" v-model="helplineForm.hours" required />
          </div>
          <div class="fld">
            <label for="h-langs">Languages (comma-separated)</label>
            <input id="h-langs" v-model="helplineForm.languages" required />
          </div>
          <div class="fld">
            <label for="h-priority">Priority (1 = first)</label>
            <input
              id="h-priority"
              v-model.number="helplineForm.priority"
              type="number"
              min="1"
              max="100"
              required
            />
          </div>
          <div class="fld">
            <label for="h-verified">Last verified date</label>
            <input id="h-verified" v-model="helplineForm.lastVerified" type="date" required />
          </div>
        </div>
        <label class="chk" style="margin: 8px 0 16px">
          <input v-model="helplineForm.active" type="checkbox" /> Active (visible on Urgent help
          page)
        </label>
        <div class="adm-actions">
          <button type="submit" class="btn s">
            {{ editingHelplineId !== null ? 'Save changes' : 'Add helpline' }}
          </button>
          <button
            v-if="editingHelplineId !== null"
            type="button"
            class="btn o s"
            @click="resetHelplineForm"
          >
            Cancel
          </button>
        </div>
      </form>

      <ul class="list stack" style="grid-template-columns: 1fr">
        <li v-for="h in helplines" :key="h.id" class="cd adm-row">
          <div>
            <span class="bd" :class="{ off: !(h.active ?? true) }">
              {{ (h.active ?? true) ? 'Active' : 'Hidden' }}
            </span>
            <h3 style="margin-top: 8px">{{ h.name }}</h3>
            <p>
              <b>{{ h.phone }}</b> &middot; {{ h.hours }} &middot; {{ h.languages.join(', ') }}
            </p>
            <p>
              Priority {{ h.priority }} &middot; Last verified {{ h.lastVerified.slice(0, 10) }}
            </p>
          </div>
          <div class="adm-actions">
            <button type="button" class="btn o s" @click="onToggleHelplineActive(h)">
              {{ (h.active ?? true) ? 'Hide' : 'Show' }}
            </button>
            <button type="button" class="btn o s" @click="startEditHelpline(h)">Edit</button>
            <button type="button" class="btn d s" @click="onDeleteHelpline(h)">Delete</button>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>

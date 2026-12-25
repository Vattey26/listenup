<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { getConversations } from '@/api/conversations'
import { useAuthStore } from '@/stores/auth'
import type { Conversation } from '@/types/conversation'

const auth = useAuthStore()
const conversations = ref<Conversation[]>([])
const loadingChats = ref(false)
const chatsError = ref<string | null>(null)

const roleLabel = computed(() => {
  switch (auth.user?.role) {
    case 'VOLUNTEER':
      return 'Volunteer'
    case 'ADMIN':
      return 'Admin'
    default:
      return 'Member'
  }
})

const canSeeChats = computed(
  () =>
    auth.user?.role === 'MEMBER' ||
    (auth.user?.role === 'VOLUNTEER' && auth.user.approved),
)

const myChats = computed(() =>
  conversations.value.filter(
    (c) => c.memberId === auth.user?.id || c.volunteerId === auth.user?.id,
  ),
)

async function loadChats() {
  if (!canSeeChats.value) return
  loadingChats.value = true
  chatsError.value = null
  try {
    conversations.value = await getConversations()
  } catch (e) {
    chatsError.value = e instanceof Error ? e.message : 'Could not load chats'
  } finally {
    loadingChats.value = false
  }
}

onMounted(() => {
  void loadChats()
})
</script>

<template>
  <div class="w page narrow">
    <h1 style="margin-bottom: 24px">Your profile</h1>
    <section v-if="auth.user" class="cd">
      <div class="pcard">
        <span class="av" aria-hidden="true">{{ auth.user.username.charAt(0) }}</span>
        <div>
          <h2 style="font-size: 28px">{{ auth.user.username }}</h2>
          <p>{{ roleLabel }}</p>
        </div>
      </div>
      <dl class="dl">
        <dt>Role</dt>
        <dd>{{ roleLabel }}</dd>
        <dt>Status</dt>
        <dd>{{ auth.user.approved ? 'Approved' : 'Waiting for approval' }}</dd>
        <dt>Account</dt>
        <dd>{{ auth.user.active ? 'Active' : 'Deactivated' }}</dd>
      </dl>
      <p v-if="auth.user.role === 'VOLUNTEER' && !auth.user.approved" class="note" style="margin-top: 20px">
        An admin needs to approve your volunteer account before you can view waiting requests or accept chats.
      </p>
      <div class="row" style="margin-top: 24px">
        <RouterLink v-if="auth.user.role === 'MEMBER'" class="btn s" to="/chat/waiting">Talk to someone</RouterLink>
        <RouterLink v-if="auth.user.role === 'VOLUNTEER' && auth.user.approved" class="btn s" to="/volunteer">Open queue</RouterLink>
        <RouterLink v-if="auth.user.role === 'ADMIN'" class="btn s" to="/admin">Open admin console</RouterLink>
        <RouterLink class="btn o s" to="/">Back to home</RouterLink>
      </div>
    </section>

    <section v-if="canSeeChats" style="margin-top: 32px">
      <h2 style="font-size: 24px; margin-bottom: 12px">Your chats</h2>
      <p v-if="loadingChats" class="stt">Loading chats...</p>
      <p v-else-if="chatsError" class="err" role="alert">{{ chatsError }}</p>
      <p v-else-if="myChats.length === 0" class="stt">You have no conversations yet.</p>
      <ul v-else class="list stack" style="grid-template-columns: 1fr">
        <li v-for="c in myChats" :key="c.id" class="cd adm-row">
          <div>
            <span class="bd" :class="{ off: c.status === 'CLOSED' }">{{ c.status }}</span>
            <h3 style="margin-top: 8px">Chat {{ c.id }}</h3>
            <p>Started {{ new Date(c.createdAt).toLocaleString() }}</p>
          </div>
          <div class="adm-actions">
            <RouterLink
              v-if="c.status === 'WAITING' && auth.user?.role === 'MEMBER'"
              class="btn o s"
              to="/chat/waiting"
            >
              View waiting room
            </RouterLink>
            <RouterLink v-else class="btn o s" :to="`/chat/${c.id}`">
              {{ c.status === 'CLOSED' ? 'Read transcript' : 'Open chat' }}
            </RouterLink>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>

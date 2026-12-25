<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  closeConversation,
  createConversation,
  getConversation,
  getConversations,
} from '../api/conversations'
import type { Conversation } from '../types/conversation'

const router = useRouter()
const conversation = ref<Conversation | null>(null)
const loading = ref(false)
const cancelling = ref(false)
const error = ref<string | null>(null)

let pollTimer: number | undefined

async function ensureRequest() {
  loading.value = true
  error.value = null
  try {
    const existing = await getConversations()
    const active = existing.find((c) => c.status === 'ACTIVE')
    if (active) {
      await router.replace(`/chat/${active.id}`)
      return
    }
    const waiting = existing.find((c) => c.status === 'WAITING')
    conversation.value = waiting ?? (await createConversation())
    startPolling()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not join the queue'
  } finally {
    loading.value = false
  }
}

function startPolling() {
  if (pollTimer !== undefined) window.clearInterval(pollTimer)
  pollTimer = window.setInterval(async () => {
    if (!conversation.value) return
    try {
      const updated = await getConversation(conversation.value.id)
      conversation.value = updated
      if (updated.status === 'ACTIVE') {
        await router.replace(`/chat/${updated.id}`)
      }
    } catch {
      // Keep waiting UI intact on transient polling failure
    }
  }, 5000)
}

async function onCancel() {
  if (!conversation.value) {
    await router.push('/')
    return
  }
  cancelling.value = true
  error.value = null
  try {
    await closeConversation(conversation.value.id)
    await router.push('/')
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not cancel request'
  } finally {
    cancelling.value = false
  }
}

onMounted(() => {
  void ensureRequest()
})

onBeforeUnmount(() => {
  if (pollTimer !== undefined) window.clearInterval(pollTimer)
})
</script>

<template>
  <div class="w page narrow">
    <h1>Looking for a volunteer</h1>
    <p v-if="loading" class="stt">Joining the queue...</p>
    <div v-else-if="error" class="stt" role="alert">
      <p>{{ error }}</p>
      <button type="button" class="btn s" @click="ensureRequest">Try again</button>
    </div>
    <template v-else>
      <p>
        You are in the queue<span v-if="conversation"> (request {{ conversation.id }})</span>.
        This page checks for a volunteer every 5 seconds.
      </p>
      <div class="stack">
        <div class="note">
          <strong>Need help right now?</strong>
          <p style="margin: 6px 0 12px">Open the immediate help page. It works without logging in.</p>
          <RouterLink class="ur" to="/help">Urgent help</RouterLink>
        </div>
        <p>
          <button type="button" class="btn o" :disabled="cancelling" @click="onCancel">
            {{ cancelling ? 'Cancelling...' : 'Cancel request' }}
          </button>
        </p>
        <p><RouterLink to="/providers"><b>Browse therapists while you wait</b></RouterLink></p>
      </div>
    </template>
  </div>
</template>

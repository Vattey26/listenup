<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { acceptConversation, getConversations } from '../api/conversations'
import type { Conversation } from '../types/conversation'

const router = useRouter()
const waiting = ref<Conversation[]>([])
const active = ref<Conversation[]>([])
const loading = ref(false)
const acceptingId = ref<number | null>(null)
const error = ref<string | null>(null)
const actionError = ref<string | null>(null)

let pollTimer: number | undefined

async function load(showSpinner = true) {
  if (showSpinner) loading.value = true
  error.value = null
  try {
    const items = await getConversations()
    waiting.value = items.filter((c) => c.status === 'WAITING')
    active.value = items.filter((c) => c.status === 'ACTIVE')
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Something went wrong'
  } finally {
    if (showSpinner) loading.value = false
  }
}

async function onAccept(id: number) {
  acceptingId.value = id
  actionError.value = null
  try {
    await acceptConversation(id)
    router.push(`/chat/${id}`)
  } catch (e) {
    actionError.value = e instanceof Error ? e.message : 'Could not accept request'
    await load(false)
  } finally {
    acceptingId.value = null
  }
}

onMounted(() => {
  void load(true)
  pollTimer = window.setInterval(() => {
    void load(false)
  }, 5000)
})

onBeforeUnmount(() => {
  if (pollTimer !== undefined) window.clearInterval(pollTimer)
})
</script>

<template>
  <div class="w page narrow">
    <h1>Waiting requests</h1>
    <div class="note" style="margin-bottom: 20px">
      <strong>Volunteer guide:</strong>
      <p style="margin: 6px 0 0">
        Listen without giving diagnosis or advice. Do not share personal contact details. Point members to the Urgent help page if they may be in danger.
      </p>
    </div>
    <p v-if="actionError" class="err" role="alert" style="margin-bottom: 16px">{{ actionError }}</p>

    <template v-if="active.length > 0">
      <h2 style="font-size: 22px; margin-bottom: 12px">Your active chats</h2>
      <ul class="list stack" style="grid-template-columns: 1fr; margin-bottom: 32px">
        <li v-for="c in active" :key="c.id" class="cd">
          <h3>Chat {{ c.id }}</h3>
          <p>Started {{ new Date(c.createdAt).toLocaleString() }}</p>
          <p style="margin-top: 12px">
            <RouterLink class="btn s" :to="`/chat/${c.id}`">Open chat</RouterLink>
          </p>
        </li>
      </ul>
    </template>

    <p v-if="loading" class="stt">Loading requests...</p>
    <div v-else-if="error" class="stt" role="alert">
      <p>{{ error }}</p>
      <button type="button" class="btn s" @click="load(true)">Try again</button>
    </div>
    <p v-else-if="waiting.length === 0" class="stt">No one is waiting right now.</p>
    <ul v-else class="list stack" style="grid-template-columns: 1fr">
      <li v-for="c in waiting" :key="c.id" class="cd">
        <h3>Request {{ c.id }}</h3>
        <p>Waiting since {{ new Date(c.createdAt).toLocaleString() }}</p>
        <p style="margin-top: 12px">
          <button
            type="button"
            class="btn s"
            :disabled="acceptingId === c.id"
            @click="onAccept(c.id)"
          >
            {{ acceptingId === c.id ? 'Accepting...' : 'Accept' }}
          </button>
        </p>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import {
  closeConversation,
  getConversation,
  getMessages,
  sendMessage,
} from '../api/conversations'
import { useAuthStore } from '../stores/auth'
import type { Conversation, Message } from '../types/conversation'

const props = defineProps<{ id: string }>()
const auth = useAuthStore()

const conversation = ref<Conversation | null>(null)
const messages = ref<Message[]>([])
const draft = ref('')
const loading = ref(false)
const sending = ref(false)
const closing = ref(false)
const error = ref<string | null>(null)
const sendError = ref<string | null>(null)

let pollTimer: number | undefined

const conversationId = computed(() => Number(props.id))
const isClosed = computed(() => conversation.value?.status === 'CLOSED')
const isWaiting = computed(() => conversation.value?.status === 'WAITING')
const canSend = computed(
  () => conversation.value?.status === 'ACTIVE' && draft.value.trim().length > 0 && !sending.value,
)

function senderLabel(msg: Message): string {
  if (msg.senderId === auth.user?.id) return 'You'
  if (msg.sender?.role === 'VOLUNTEER') return msg.sender.username || 'Volunteer'
  return msg.sender?.username || 'Member'
}

async function loadInitial() {
  stopPolling()
  conversation.value = null
  messages.value = []
  error.value = null
  sendError.value = null

  if (!Number.isInteger(conversationId.value) || conversationId.value < 1) {
    error.value = 'Invalid conversation ID'
    return
  }

  loading.value = true
  try {
    const [conv, msgs] = await Promise.all([
      getConversation(conversationId.value),
      getMessages(conversationId.value),
    ])
    conversation.value = conv
    messages.value = msgs
    if (conv.status !== 'CLOSED') {
      startPolling()
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not load conversation'
  } finally {
    loading.value = false
  }
}

async function poll() {
  if (!conversation.value || conversation.value.status === 'CLOSED') return
  try {
    const lastId = messages.value[messages.value.length - 1]?.id
    const [conv, incoming] = await Promise.all([
      getConversation(conversationId.value),
      getMessages(conversationId.value, lastId),
    ])
    conversation.value = conv
    if (incoming.length > 0) {
      const seen = new Set(messages.value.map((m) => m.id))
      const fresh = incoming.filter((m) => !seen.has(m.id))
      if (fresh.length > 0) {
        messages.value = [...messages.value, ...fresh]
      }
    }
    if (conv.status === 'CLOSED') stopPolling()
  } catch {
    // Keep existing messages visible during transient polling issues
  }
}

function startPolling() {
  stopPolling()
  pollTimer = window.setInterval(() => {
    void poll()
  }, 5000)
}

function stopPolling() {
  if (pollTimer !== undefined) {
    window.clearInterval(pollTimer)
    pollTimer = undefined
  }
}

async function onSend() {
  const body = draft.value.trim()
  if (!body || conversation.value?.status !== 'ACTIVE') return
  sending.value = true
  sendError.value = null
  try {
    const msg = await sendMessage(conversationId.value, body)
    if (!messages.value.some((m) => m.id === msg.id)) {
      messages.value = [...messages.value, msg]
    }
    draft.value = ''
  } catch (e) {
    sendError.value = e instanceof Error ? e.message : 'Could not send message'
  } finally {
    sending.value = false
  }
}

async function onClose() {
  if (!conversation.value || conversation.value.status === 'CLOSED') return
  closing.value = true
  sendError.value = null
  try {
    conversation.value = await closeConversation(conversationId.value)
    stopPolling()
  } catch (e) {
    sendError.value = e instanceof Error ? e.message : 'Could not end chat'
  } finally {
    closing.value = false
  }
}

watch(() => props.id, () => {
  void loadInitial()
})

onMounted(() => {
  void loadInitial()
})

onBeforeUnmount(stopPolling)
</script>

<template>
  <div class="w page narrow">
    <h1>Chat {{ id }}</h1>

    <p v-if="loading" class="stt">Loading conversation...</p>
    <div v-else-if="error" class="stt" role="alert">
      <p>{{ error }}</p>
      <p style="margin-top: 12px">
        <RouterLink class="btn o s" to="/">Back to home</RouterLink>
      </p>
    </div>
    <template v-else-if="conversation">
      <div class="note" v-if="isWaiting">
        <strong>Waiting for a volunteer.</strong>
        <p style="margin: 6px 0 0">Messaging unlocks as soon as an approved volunteer accepts.</p>
      </div>
      <div class="note" v-else-if="isClosed">
        <strong>This chat has ended.</strong>
        <p style="margin: 6px 0 0">You can still read past messages, or return home.</p>
      </div>

      <div class="chat">
        <p v-if="messages.length === 0" class="stt">No messages yet. Say hello when ready.</p>
        <div
          v-for="m in messages"
          :key="m.id"
          class="msg"
          :class="{ me: m.senderId === auth.user?.id }"
        >
          <small>{{ senderLabel(m) }}</small>
          {{ m.body }}
        </div>
      </div>

      <p v-if="!isClosed">New messages are checked every 5 seconds.</p>
      <p v-if="sendError" class="err" role="alert">{{ sendError }}</p>

      <form class="composer" @submit.prevent="onSend">
        <label for="msg" style="display: none">Message</label>
        <input
          id="msg"
          v-model="draft"
          maxlength="1000"
          :disabled="isClosed || isWaiting || sending"
          :placeholder="isClosed ? 'Chat ended' : isWaiting ? 'Waiting for volunteer...' : 'Write a message...'"
        />
        <button type="submit" class="btn" :disabled="!canSend">
          {{ sending ? 'Sending...' : 'Send' }}
        </button>
      </form>

      <p v-if="!isClosed" style="margin-top: 16px">
        <button type="button" class="btn o s" :disabled="closing" @click="onClose">
          {{ closing ? 'Ending...' : 'End chat' }}
        </button>
      </p>
      <p v-else style="margin-top: 16px">
        <RouterLink class="btn o s" to="/">Back to home</RouterLink>
      </p>
    </template>
  </div>
</template>

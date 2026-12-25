<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const username = ref('')
const password = ref('')
const fieldErrors = reactive({ username: '', password: '' })

async function onSubmit() {
  fieldErrors.username = username.value.trim() ? '' : 'Enter your username'
  fieldErrors.password = password.value ? '' : 'Enter your password'
  if (fieldErrors.username || fieldErrors.password) return

  if (await auth.login(username.value.trim(), password.value)) {
    const r = route.query.redirect
    router.push(typeof r === 'string' && r.startsWith('/') && !r.startsWith('//') ? r : '/')
  }
}
</script>

<template>
  <div class="w page narrow">
    <h1>Log in</h1>
    <p>Sign in with your username and password.</p>
    <form novalidate @submit.prevent="onSubmit">
      <div class="fld">
        <label for="username">Username</label>
        <input
          id="username"
          v-model="username"
          autocomplete="username"
          :aria-invalid="!!fieldErrors.username"
          :aria-describedby="fieldErrors.username ? 'login-username-error' : undefined"
        />
        <p v-if="fieldErrors.username" id="login-username-error" class="err" role="alert">
          {{ fieldErrors.username }}
        </p>
      </div>
      <div class="fld">
        <label for="password">Password</label>
        <input
          id="password"
          v-model="password"
          type="password"
          autocomplete="current-password"
          :aria-invalid="!!fieldErrors.password"
          :aria-describedby="fieldErrors.password ? 'login-password-error' : undefined"
        />
        <p v-if="fieldErrors.password" id="login-password-error" class="err" role="alert">
          {{ fieldErrors.password }}
        </p>
      </div>
      <p v-if="auth.error" class="err" role="alert">{{ auth.error }}</p>
      <button type="submit" class="btn" :disabled="auth.loading">
        {{ auth.loading ? 'Logging in...' : 'Log in' }}
      </button>
    </form>
    <p>No account yet? <RouterLink to="/register"><b>Create an account</b></RouterLink></p>
  </div>
</template>

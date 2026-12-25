import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type { User } from '../types/user'
import { getMe, login as loginApi, register as registerApi } from '../api/auth'
import { ApiError, getAuthToken, setAuthToken } from '../api/http'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const token = ref<string | null>(getAuthToken())
  const initialized = ref(false)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const isLoggedIn = computed(() => user.value !== null)

  let restorePromise: Promise<void> | null = null

  function setSession(nextToken: string, nextUser: User) {
    token.value = nextToken
    user.value = nextUser
    setAuthToken(nextToken)
    initialized.value = true
  }

  function clearSession() {
    token.value = null
    user.value = null
    setAuthToken(null)
    initialized.value = true
  }

  async function restoreSession(): Promise<void> {
    if (initialized.value) return
    if (restorePromise) return restorePromise

    const saved = getAuthToken()
    if (!saved) {
      initialized.value = true
      return
    }

    token.value = saved
    restorePromise = (async () => {
      try {
        user.value = await getMe()
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
          clearSession()
        }
      } finally {
        initialized.value = true
        restorePromise = null
      }
    })()

    return restorePromise
  }

  async function register(username: string, password: string): Promise<boolean> {
    loading.value = true
    error.value = null
    try {
      const res = await registerApi(username.trim().toLowerCase(), password)
      setSession(res.accessToken, res.user)
      return true
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong'
      return false
    } finally {
      loading.value = false
    }
  }

  async function login(username: string, password: string): Promise<boolean> {
    loading.value = true
    error.value = null
    try {
      const res = await loginApi(username.trim().toLowerCase(), password)
      setSession(res.accessToken, res.user)
      return true
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong'
      return false
    } finally {
      loading.value = false
    }
  }

  function logout() {
    clearSession()
    error.value = null
  }

  return {
    user,
    token,
    initialized,
    loading,
    error,
    isLoggedIn,
    restoreSession,
    register,
    login,
    logout,
  }
})

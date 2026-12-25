// One place that knows how to talk to the API: base URL, auth token, JSON, errors.
const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
const TOKEN_KEY = 'listenup_token'

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_KEY)
    }
  } catch {
    // Ignore storage errors (e.g., restricted browser contexts)
  }
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public messages: string[] = [message],
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAuthToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
  if (init.headers) {
    const incoming = new Headers(init.headers)
    incoming.forEach((value, key) => {
      headers[key] = value
    })
  }

  let res: Response
  try {
    res = await fetch(BASE_URL + path, {
      ...init,
      headers,
    })
  } catch {
    // fetch only rejects when there is no response at all
    throw new ApiError(0, 'Cannot reach the server. Is it running?')
  }

  if (!res.ok) {
    let message = `Request failed: ${res.status} ${res.statusText}`
    let messages = [message]
    try {
      const body = (await res.json()) as { message?: string | string[] }
      if (Array.isArray(body.message) && body.message.length > 0) {
        messages = body.message
        message = body.message.join('. ')
      } else if (typeof body.message === 'string' && body.message) {
        messages = [body.message]
        message = body.message
      }
    } catch {
      // Response body was not JSON; keep default status message
    }
    throw new ApiError(res.status, message, messages)
  }

  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

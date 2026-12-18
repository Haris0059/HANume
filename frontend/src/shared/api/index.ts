// One API for the web app and the extension.
// VITE_API_URL set   → real FastAPI backend (docs/architecture.md, section 6)
// VITE_API_URL empty → fake API that answers from data/sample-pack/ (until the backend is ready)
import type { AuthResponse, CheckInput, CheckResult, Plan, PlanId, ReviewDecision, Usage, User } from '../types'
import { getItem, hasChromeStorage, setItem, setItems } from '../storage'

export interface Api {
  register(email: string, password: string): Promise<AuthResponse>
  login(email: string, password: string): Promise<AuthResponse>
  me(token: string): Promise<User>
  /** token = null → guest on the Free plan, counted by the guest ID (X-Guest-Id header). */
  createCheck(token: string | null, input: CheckInput): Promise<CheckResult>
  /** Plan and checks used this month, for a user (token) or a guest (null). */
  usage(token: string | null): Promise<Usage>
  listChecks(token: string, opts?: { needs_review?: boolean }): Promise<CheckResult[]>
  getCheck(token: string, id: number): Promise<CheckResult>
  review(token: string, id: number, decision: ReviewDecision, note: string): Promise<CheckResult>
  plans(): Promise<Plan[]>
  choosePlan(token: string, plan: PlanId): Promise<User>
}

export const API_URL: string = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
export const USING_FAKE_API = API_URL === ''

let impl: Promise<Api> | null = null
function load(): Promise<Api> {
  impl ??= USING_FAKE_API
    ? import('./fake').then((m) => m.fakeApi)
    : import('./http').then((m) => m.httpApi(API_URL))
  return impl
}

// Each method forwards to the chosen implementation.
export const api: Api = new Proxy({} as Api, {
  get: (_t, name: keyof Api) =>
    (...args: unknown[]) =>
      load().then((a) => (a[name] as (...x: unknown[]) => Promise<unknown>)(...args)),
})

/** Random ID that lets a guest use the Free plan without an account. Not personal data. */
export async function getGuestId(): Promise<string> {
  let id = await getItem<string>('fc_guest_id')
  if (!id) await setItem('fc_guest_id', (id = crypto.randomUUID()))
  return id
}

// The web app and the extension share one login: src/extension/bridge.ts copies these two keys between
// the web page's localStorage and chrome.storage.local, and the side that changed last (fc_token_at) wins.
// Logging out stores null with a new time, so a logout is copied too.
const TOKEN_KEY = 'fc_token'
const TOKEN_AT_KEY = 'fc_token_at'

async function saveToken(token: string | null) {
  await setItems({ [TOKEN_KEY]: token, [TOKEN_AT_KEY]: Date.now() })
  if (!hasChromeStorage) window.dispatchEvent(new Event('fc-auth-changed')) // tells the bridge
}

export const tokenStore = {
  get: () => getItem<string>(TOKEN_KEY),
  set: (t: string) => saveToken(t),
  clear: () => saveToken(null),
}

/** Calls `cb` when the login changed elsewhere: the other side (via the bridge) or another tab. */
export function onTokenChange(cb: () => void): () => void {
  if (hasChromeStorage) {
    const onChange = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'local' && TOKEN_AT_KEY in changes) cb()
    }
    chrome.storage.onChanged.addListener(onChange)
    return () => chrome.storage.onChanged.removeListener(onChange)
  }
  const onStorage = (e: StorageEvent) => e.key === TOKEN_AT_KEY && cb()
  window.addEventListener('fc-auth-synced', cb)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener('fc-auth-synced', cb)
    window.removeEventListener('storage', onStorage)
  }
}

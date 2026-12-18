import { getGuestId, type Api } from './index'
import { ApiError, type CheckResult } from '../types'

export function httpApi(base: string): Api {
  async function call<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
    const headers = new Headers(init.headers)
    if (token) headers.set('Authorization', `Bearer ${token}`)
    else headers.set('X-Guest-Id', await getGuestId())
    if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')
    let res: Response
    try {
      res = await fetch(base + path, { ...init, headers })
    } catch {
      throw new ApiError(0, `Can't reach the FactCheck server at ${base}`)
    }
    if (!res.ok) {
      let msg = res.statusText
      try {
        const body = await res.json()
        msg = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail ?? body)
      } catch {
        /* not JSON */
      }
      throw new ApiError(res.status, msg)
    }
    return res.json() as Promise<T>
  }

  return {
    register: (email, password) => call('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) }),
    login: (email, password) => call('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    me: (token) => call('/auth/me', {}, token),
    createCheck: (token, input) => {
      const form = new FormData()
      if (input.text) form.append('text', input.text)
      if (input.image) form.append('image', input.image)
      if (input.image_url) form.append('image_url', input.image_url)
      if (input.page_url) form.append('page_url', input.page_url)
      return call<CheckResult>('/api/checks', { method: 'POST', body: form }, token ?? undefined)
    },
    usage: (token) => call('/api/usage', {}, token ?? undefined),
    listChecks: (token, opts) => call(`/api/checks${opts?.needs_review ? '?needs_review=true' : ''}`, {}, token),
    getCheck: (token, id) => call(`/api/checks/${id}`, {}, token),
    review: (token, id, decision, note) =>
      call(`/api/checks/${id}/review`, { method: 'POST', body: JSON.stringify({ decision, note }) }, token),
    plans: () => call('/api/plans'),
    choosePlan: (token, plan) => call('/api/billing/plan', { method: 'POST', body: JSON.stringify({ plan }) }, token),
  }
}

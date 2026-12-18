import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth'
import { USING_FAKE_API } from '../api'
import { Button, ErrorText, SectionTitle } from './ui'

export function LoginForm({ initialMode = 'login' }: { initialMode?: 'login' | 'register' }) {
  const { login, register } = useAuth()
  const [mode, setMode] = useState(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await (mode === 'login' ? login : register)(email, password)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const input =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm transition-shadow duration-200 hover:border-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100'
  return (
    <form onSubmit={submit} className="space-y-3">
      <SectionTitle>{mode === 'login' ? 'Log in' : 'Create an account'}</SectionTitle>
      <label className="block text-sm">
        <span className="mb-1 block text-slate-600">Email</span>
        <input className={input} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-slate-600">Password</span>
        <input
          className={input}
          type="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          required
          minLength={mode === 'register' ? 8 : undefined}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" disabled={busy} className="w-full">
        {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account (Free plan)'}
      </Button>
      <p className="text-center text-sm text-slate-600">
        {mode === 'login' ? 'No account yet? ' : 'Already have an account? '}
        <button type="button" className="font-medium text-indigo-600 underline-offset-4 decoration-indigo-300 transition-colors duration-200 hover:text-indigo-500 hover:underline" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'Sign up' : 'Log in'}
        </button>
      </p>
      {USING_FAKE_API && mode === 'login' && (
        <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">
          Demo reviewer: <code>editor@courier.example</code> / <code>factcheck</code>
        </p>
      )}
    </form>
  )
}

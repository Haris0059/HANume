import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import { AuthProvider, useAuth } from '../shared/auth'
import { CheckForm, type Checked, type Prefill } from '../shared/components/CheckForm'
import { LoginForm } from '../shared/components/LoginForm'
import { CheckedResults } from '../shared/components/CheckedResults'
import { UsageMeter } from '../shared/components/UsageMeter'
import { Button, DemoBanner, Icon, IconButton, Logo, Spinner } from '../shared/components/ui'
import type { PendingCheck } from './background'

const WEB_APP_URL = (import.meta.env.VITE_WEB_URL ?? 'http://localhost:5173').replace(/\/$/, '')
/** Opens the web app in a new tab and closes the side panel, so both are not open side by side. */
async function openWeb(hash: string) {
  await chrome.tabs.create({ url: `${WEB_APP_URL}/#/${hash}` })
  // chrome.sidePanel.close exists from Chrome 141; window.close() closes the panel on older versions.
  const sidePanel = chrome.sidePanel as typeof chrome.sidePanel & { close?: (o: { windowId: number }) => Promise<void> }
  try {
    const win = await chrome.windows.getCurrent()
    if (sidePanel.close && win.id !== undefined) await sidePanel.close({ windowId: win.id })
  } catch {
    /* fall through */
  }
  window.close()
}

/** Picks up what the right-click menu stored, now and whenever it changes. */
function usePendingCheck(enabled: boolean): Prefill | undefined {
  const [prefill, setPrefill] = useState<Prefill>()
  useEffect(() => {
    if (!enabled) return
    const take = (p: PendingCheck | undefined) => {
      if (!p) return
      setPrefill({ text: p.text, image_url: p.image_url, page_url: p.page_url, nonce: p.at })
      void chrome.storage.session.remove('pendingCheck')
    }
    void chrome.storage.session.get('pendingCheck').then((r) => take(r.pendingCheck as PendingCheck | undefined))
    const onChange = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'session' && changes.pendingCheck?.newValue) take(changes.pendingCheck.newValue as PendingCheck)
    }
    chrome.storage.onChanged.addListener(onChange)
    return () => chrome.storage.onChanged.removeListener(onChange)
  }, [enabled])
  return prefill
}

function Panel() {
  const { user, usage, loading, logout } = useAuth()
  const prefill = usePendingCheck(true) // works without an account (Free plan)
  const [results, setResults] = useState<Checked[]>([])
  const [showLogin, setShowLogin] = useState(false)

  useEffect(() => setResults([]), [prefill?.nonce])
  useEffect(() => {
    if (user) setShowLogin(false)
  }, [user])
  // Something new came in from the right-click menu: show the check, not the login form.
  useEffect(() => {
    if (prefill?.nonce) setShowLogin(false)
  }, [prefill?.nonce])

  if (loading)
    return (
      <div className="flex justify-center p-8 text-slate-400">
        <Spinner />
      </div>
    )

  return (
    <div className="min-h-screen">
      <DemoBanner />
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur">
        <h1>
          <Logo />
        </h1>
        <div className="flex items-center gap-1">
          {user ? (
            <>
              <IconButton label="Your history (opens the web app)" onClick={() => void openWeb('history')}>
                <Icon name="history" className="h-[18px] w-[18px]" />
              </IconButton>
              <IconButton label={`Log out ${user.email}`} onClick={() => void logout()}>
                <Icon name="logout" className="h-[18px] w-[18px]" />
              </IconButton>
              <span title={user.email} className="ml-1 flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold uppercase text-white">
                {user.email[0]}
              </span>
            </>
          ) : (
            !showLogin && (
              <Button variant="soft" size="sm" onClick={() => setShowLogin(true)}>
                <Icon name="user" className="h-3.5 w-3.5" />
                Log in
              </Button>
            )
          )}
        </div>
      </header>

      <main>
        {showLogin && !user ? (
          <div className="space-y-5 p-4 motion-safe:animate-fade-in-up">
            <button
              onClick={() => setShowLogin(false)}
              className="group inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-3.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200 transition-all duration-200 hover:bg-slate-50 hover:text-slate-900 hover:ring-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-all duration-200 group-hover:bg-indigo-600 group-hover:text-white motion-safe:group-hover:-translate-x-0.5">
                <Icon name="back" className="h-4 w-4" />
              </span>
              Back to checking
            </button>
            <p className="text-sm text-slate-600">An account keeps your history and lets you upgrade your plan. You can check without one.</p>
            <div className="border-t border-slate-200 pt-5">
              <LoginForm />
            </div>
          </div>
        ) : (
          <>
            {usage && <UsageMeter usage={usage} guest={!user} onUpgrade={() => void openWeb('pricing')} />}
            <section className="p-4">
              <CheckForm onResults={setResults} onUpgrade={() => void openWeb('pricing')} prefill={prefill} autoSubmit />
            </section>
            {results.length > 0 && (
              <section className="border-t-8 border-slate-100 p-4">
                <CheckedResults items={results} />
              </section>
            )}
            {results.length > 0 && !user && (
              <div className="flex items-center gap-3 border-t border-indigo-100 bg-indigo-50 px-4 py-3">
                <p className="flex-1 text-xs text-indigo-900">Want to keep this check? A free account saves your history.</p>
                <Button size="sm" onClick={() => setShowLogin(true)}>
                  Sign up / Log in
                </Button>
              </div>
            )}
            {results.length === 0 && (
              <p className="px-4 pb-4 text-center text-xs text-slate-500">Tip: select text or right-click an image on any page and choose “Check with FactCheck”.</p>
            )}
          </>
        )}
      </main>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <Panel />
    </AuthProvider>
  </StrictMode>,
)

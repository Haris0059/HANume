import { useEffect, type ReactNode } from 'react'
import { useAuth } from '../shared/auth'
import { DemoBanner, Spinner } from '../shared/components/ui'
import { CONTAINER, Header } from './Header'
import { go, useRoute } from './router'
import { LoginPage } from './pages/LoginPage'
import { NewCheckPage } from './pages/NewCheckPage'
import { HistoryPage } from './pages/HistoryPage'
import { CheckDetailPage } from './pages/CheckDetailPage'
import { ReviewQueuePage } from './pages/ReviewQueuePage'
import { PricingPage } from './pages/PricingPage'

// Pages that need an account. Everything else (new check, plans) works for guests on the Free plan.
const NEEDS_ACCOUNT = ['history', 'checks', 'review']

export function App() {
  const { user, loading } = useAuth()
  const [page = '', arg] = useRoute()

  // Just logged in or signed up: leave the login page.
  useEffect(() => {
    if (user && (page === 'login' || page === 'register')) go('check')
  }, [user, page])

  if (loading)
    return (
      <div className="flex h-screen items-center justify-center text-slate-400">
        <Spinner />
      </div>
    )

  let body: ReactNode
  if (page === 'pricing') body = <PricingPage />
  else if (!user && (page === 'login' || page === 'register' || NEEDS_ACCOUNT.includes(page)))
    body = <LoginPage initialMode={page === 'register' ? 'register' : 'login'} reason={NEEDS_ACCOUNT.includes(page) ? 'Log in to see this page.' : undefined} />
  else if (page === 'history') body = <HistoryPage />
  else if (page === 'checks' && arg) body = <CheckDetailPage id={Number(arg)} />
  else if (page === 'review') body = <ReviewQueuePage selectedId={arg ? Number(arg) : undefined} />
  else body = <NewCheckPage />

  return (
    <div className="min-h-screen">
      <DemoBanner />
      <Header page={page} />
      <main className={`${CONTAINER} py-8`}>{body}</main>
    </div>
  )
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { api } from '../shared/api'
import { onChecksChanged } from '../shared/events'
import { useAuth } from '../shared/auth'
import { periodWord, planById, usagePeriod } from '../shared/plans'
import { ButtonLink, Icon, Logo } from '../shared/components/ui'
import { go } from './router'

/** Same width and side padding as <main>, so the header lines up with the page. */
export const CONTAINER = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8'

const icons = {
  check: <path d="M12 5v14M5 12h14" />,
  history: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  review: (
    <>
      <path d="M4 13.5 6.5 5h11l2.5 8.5V19H4v-5.5Z" />
      <path d="M4 13.5h4.5l1 2h5l1-2H20" />
    </>
  ),
  plans: (
    <>
      <path d="M4 12V5h7l9 9-7 7-9-9Z" />
      <circle cx="8" cy="9" r="1.2" />
    </>
  ),
}

function NavIcon({ name }: { name: keyof typeof icons }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icons[name]}
    </svg>
  )
}

function NavLink({ to, icon, active, children, badge }: { to: string; icon: keyof typeof icons; active: boolean; children: ReactNode; badge?: number }) {
  return (
    <a
      href={`#/${to}`}
      aria-current={active ? 'page' : undefined}
      className={`group relative flex h-full items-center gap-2 whitespace-nowrap px-3 text-[15px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${
        active ? 'text-indigo-700' : 'text-slate-600 hover:text-slate-900'
      }`}
    >
      <span className={`transition-colors duration-200 ${active ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'}`}>
        <NavIcon name={icon} />
      </span>
      {children}
      {!!badge && <span className="rounded-full bg-amber-500 px-1.5 py-px text-xs font-semibold text-white">{badge}</span>}
      {/* underline: full when active, grows in on hover */}
      <span
        className={`absolute inset-x-3 bottom-0 h-0.5 origin-center rounded-full transition-transform duration-300 ease-out ${
          active ? 'scale-x-100 bg-indigo-600' : 'scale-x-0 bg-slate-300 group-hover:scale-x-100'
        }`}
      />
    </a>
  )
}

function UsagePill() {
  const { usage, user } = useAuth()
  if (!usage) return null
  const plan = planById(usage.plan)
  const limit = usage.checks_limit
  const pct = limit ? Math.min(100, (usage.checks_used / limit) * 100) : 0
  const low = limit !== null && usage.checks_used >= limit * 0.8
  const when = periodWord(usagePeriod(usage))
  const label = limit === null ? `${usage.checks_used} ${when}` : `${usage.checks_used} / ${limit}`
  return (
    <a
      href="#/pricing"
      title={`${plan.name} plan${user ? '' : ' (no account)'}: ${label} checks ${when}. Click to see plans.`}
      className="group flex items-center gap-2.5 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-3 pr-3.5 text-sm transition-all duration-200 hover:border-indigo-200 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
    >
      <span className="font-semibold text-slate-800 group-hover:text-indigo-700">{plan.name}</span>
      {limit !== null && (
        <span className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-200">
          <span className={`block h-full rounded-full transition-all duration-500 ${low ? 'bg-amber-500' : 'bg-indigo-500'}`} style={{ width: `${pct}%` }} />
        </span>
      )}
      <span className="tabular-nums text-slate-600">{label}</span>
    </a>
  )
}

function AccountMenu() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!user) return null
  const item =
    'flex w-full items-center rounded-md px-3 py-2 text-left text-sm text-slate-700 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900'
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        title={user.email}
        className="flex items-center gap-1 rounded-full py-1 pl-1 pr-2 transition-colors duration-200 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold uppercase text-white">{user.email[0]}</span>
        <svg viewBox="0 0 20 20" className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} fill="currentColor" aria-hidden="true">
          <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" />
        </svg>
      </button>
      <div
        role="menu"
        className={`absolute right-0 top-full z-30 mt-2 w-64 origin-top-right rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg transition-all duration-150 ${
          open ? 'visible scale-100 opacity-100' : 'invisible scale-95 opacity-0'
        }`}
      >
        <div className="border-b border-slate-100 px-3 pb-2.5 pt-1.5">
          <p className="truncate text-sm font-medium text-slate-900">{user.email}</p>
          <p className="text-xs text-slate-500">
            {planById(user.plan).name} plan{user.role === 'reviewer' ? ' · Reviewer' : ''}
          </p>
        </div>
        <div className="pt-1.5" onClick={() => setOpen(false)}>
          <a href="#/history" className={item} role="menuitem">
            Your checks
          </a>
          <a href="#/pricing" className={item} role="menuitem">
            Plans and billing
          </a>
          <button className={`${item} text-red-600 hover:bg-red-50 hover:text-red-700`} role="menuitem" onClick={() => void logout().then(() => go(''))}>
            Log out
          </button>
        </div>
      </div>
    </div>
  )
}

export function Header({ page }: { page: string }) {
  const { user, token } = useAuth()
  const [pending, setPending] = useState(0)

  // Reviewers see how many checks wait for them.
  useEffect(() => {
    if (user?.role !== 'reviewer' || !token) return setPending(0)
    const load = () => void api.listChecks(token, { needs_review: true }).then((l) => setPending(l.length), () => setPending(0))
    load()
    return onChecksChanged(load) // reload after a review or a new check
  }, [user, token, page])

  const is = (to: string) => page === to || (to === 'check' && (page === '' || page === 'check')) || (to === 'history' && page === 'checks')
  const links = (
    <>
      <NavLink to="check" icon="check" active={is('check')}>
        New check
      </NavLink>
      {user && (
        <NavLink to="history" icon="history" active={is('history')}>
          History
        </NavLink>
      )}
      {user?.role === 'reviewer' && (
        <NavLink to="review" icon="review" active={is('review')} badge={pending}>
          Review queue
        </NavLink>
      )}
      <NavLink to="pricing" icon="plans" active={is('pricing')}>
        Plans
      </NavLink>
    </>
  )

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/85 backdrop-blur-md">
      <div className={`${CONTAINER} flex h-16 items-center gap-6 lg:gap-10`}>
        <a href="#/" className="flex-none rounded-lg transition-opacity duration-200 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
          <Logo size="lg" />
        </a>
        <nav className="hidden h-full items-stretch md:flex" aria-label="Main">
          {links}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <div className="hidden sm:block">
            <UsagePill />
          </div>
          {user && user.plan !== 'newsroom' && page !== 'pricing' && (
            <ButtonLink href="#/pricing" variant="upgrade" className="duration-500">
              <Icon name="sparkle" className="h-4 w-4" />
              Upgrade
            </ButtonLink>
          )}
          {user ? (
            <AccountMenu />
          ) : (
            <>
              <ButtonLink href="#/login" variant="ghost">
                Log in
              </ButtonLink>
              <ButtonLink href="#/register">Sign up free</ButtonLink>
            </>
          )}
        </div>
      </div>
      {/* Small screens: links on their own row */}
      <nav className={`${CONTAINER} flex h-12 items-stretch overflow-x-auto border-t border-slate-100 md:hidden`} aria-label="Main">
        {links}
      </nav>
    </header>
  )
}

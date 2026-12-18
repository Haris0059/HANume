import { useEffect, useState } from 'react'
import { api, USING_FAKE_API } from '../../shared/api'
import { useAuth } from '../../shared/auth'
import { PLANS, billingLabel, monthlyPrice, periodWord, planById, priceLabel, usagePeriod } from '../../shared/plans'
import { Button, ErrorText, HeroTitle, Icon, SectionTitle } from '../../shared/components/ui'
import type { Plan, PlanId } from '../../shared/types'
import { go } from '../router'

/** Banner for a logged-in user: which plan, how much is used. */
function CurrentPlan() {
  const { user, usage } = useAuth()
  if (!user || !usage) return null
  const plan = planById(usage.plan)
  const limit = usage.checks_limit
  const pct = limit ? Math.min(100, (usage.checks_used / limit) * 100) : 0
  return (
    <div className="mx-auto mt-8 flex max-w-3xl flex-wrap items-center gap-x-8 gap-y-3 rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white px-6 py-5">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">Your plan</p>
        <p className="text-2xl font-semibold text-slate-900">
          {plan.name} <span className="text-base font-normal text-slate-500">· {priceLabel(plan)}{billingLabel(plan)}</span>
        </p>
      </div>
      <div className="min-w-[200px] flex-1">
        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Checks {periodWord(usagePeriod(usage))}</span>
          <span className="font-medium tabular-nums text-slate-900">{limit === null ? `${usage.checks_used} · unlimited` : `${usage.checks_used} / ${limit}`}</span>
        </div>
        {limit !== null && (
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white ring-1 ring-inset ring-indigo-100">
            <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500" style={{ width: `${Math.max(pct, 3)}%` }} />
          </div>
        )}
      </div>
    </div>
  )
}

export function PricingPage() {
  const { user, token, refresh } = useAuth()
  const [plans, setPlans] = useState<Plan[]>(PLANS)
  const [busy, setBusy] = useState<PlanId | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.plans().then(setPlans, () => {}) // falls back to the built-in list
  }, [])

  async function choose(id: PlanId) {
    if (!token) return go(id === 'free' ? 'check' : 'register')
    setBusy(id)
    setError('')
    try {
      await api.choosePlan(token, id)
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }

  const currentPrice = user ? monthlyPrice(planById(user.plan)) : null
  // Highlight: the user's own plan; for guests, the plan we recommend.
  const highlighted: PlanId = user ? user.plan : 'pro'

  return (
    <div>
      <HeroTitle className="text-center">{user ? 'Plans and billing' : 'Plans'}</HeroTitle>
      <p className="mt-2 text-center text-slate-600">Every plan cites the exact source sentence, or says “no evidence”.</p>
      {USING_FAKE_API && <p className="mt-2 text-center text-xs text-amber-800">Demo: choosing a plan switches it straight away. No payment is taken.</p>}

      <CurrentPlan />

      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => {
          const current = user?.plan === p.id
          const lit = p.id === highlighted
          const upgrade = currentPrice !== null && monthlyPrice(p) > currentPrice
          let label: string
          if (current) label = 'Your current plan'
          else if (busy === p.id) label = 'Switching…'
          else if (!user) label = p.id === 'free' ? 'Start now, no account needed' : `Sign up for ${p.name}`
          else label = upgrade ? `Upgrade to ${p.name}` : `Switch to ${p.name}`
          const tag = current ? 'Your plan' : !user && lit ? 'Most popular' : null

          return (
            <div
              key={p.id}
              className={`relative flex flex-col rounded-2xl border bg-white p-6 transition-all duration-300 motion-safe:hover:-translate-y-1 ${
                lit ? 'border-indigo-500 shadow-lg shadow-indigo-100 ring-2 ring-indigo-100' : 'border-slate-200 shadow-sm hover:border-slate-300 hover:shadow-lg'
              }`}
            >
              {tag && (
                <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-semibold text-white shadow">
                  {current && <Icon name="check" className="h-3 w-3" />}
                  {tag}
                </span>
              )}
              <SectionTitle>{p.name}</SectionTitle>
              <p className="text-sm text-slate-500">{p.for_who}</p>
              <p className="mt-4">
                <span className="text-4xl font-bold tracking-tight">{priceLabel(p)}</span>
                <span className="text-sm text-slate-500">{billingLabel(p)}</span>
              </p>
              <ul className="mt-5 flex-1 space-y-2 text-sm text-slate-700">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Icon name="check" className={`mt-0.5 h-4 w-4 flex-none ${lit ? 'text-indigo-600' : 'text-emerald-600'}`} />
                    {f}
                  </li>
                ))}
              </ul>
              <Button
                className="mt-6"
                size="lg"
                variant={current ? 'soft' : upgrade || (!user && lit) ? 'primary' : 'secondary'}
                disabled={current || busy !== null}
                onClick={() => void choose(p.id)}
              >
                {current && <Icon name="check" className="h-4 w-4" />}
                {label}
              </Button>
            </div>
          )
        })}
      </div>
      <div className="mt-4">
        <ErrorText>{error}</ErrorText>
      </div>
    </div>
  )
}

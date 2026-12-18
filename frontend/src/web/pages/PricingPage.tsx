import { useEffect, useState } from 'react'
import { api, USING_FAKE_API } from '../../shared/api'
import { useAuth } from '../../shared/auth'
import { PLANS, billingLabel, monthlyPrice, periodWord, planById, priceLabel, usagePeriod, mergePlans } from '../../shared/plans'
import { Button, ErrorText, HeroTitle, Icon, SectionTitle } from '../../shared/components/ui'
import type { Plan, PlanId } from '../../shared/types'
import { go } from '../router'

/** For a logged-in user: which plan, how much is used. */
function CurrentPlan() {
  const { user, usage } = useAuth()
  if (!user || !usage) return null
  const plan = planById(usage.plan)
  const limit = usage.checks_limit
  const pct = limit ? Math.min(100, (usage.checks_used / limit) * 100) : 0
  return (
    <div className="mx-auto mt-10 flex max-w-3xl flex-wrap items-center gap-x-8 gap-y-3 border-y border-slate-200 py-5">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">Your plan</p>
        <p className="text-2xl font-semibold text-slate-900">
          {plan.name}{' '}
          <span className="text-base font-normal text-slate-500">
            · {priceLabel(plan)}
            {billingLabel(plan)}
          </span>
        </p>
      </div>
      <div className="min-w-[200px] flex-1">
        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Checks {periodWord(usagePeriod(usage))}</span>
          <span className="font-medium tabular-nums text-slate-900">{limit === null ? `${usage.checks_used} · no limit` : `${usage.checks_used} / ${limit}`}</span>
        </div>
        {limit !== null && (
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500" style={{ width: `${Math.max(pct, 3)}%` }} />
          </div>
        )}
      </div>
    </div>
  )
}

const TRUST = [
  { title: 'It can’t invent a source', text: 'The AI only points to a sentence. The quote you see is loaded from our source library, word for word.' },
  { title: 'The verdict comes from plain code', text: 'Rules we wrote decide supported or contradicted, so every result can be explained.' },
  { title: '“No evidence” is a real answer', text: 'When nothing backs a claim up, we say so and hand it to a person instead of guessing.' },
  { title: 'Every AI call is logged', text: 'A newsroom can show exactly what was asked and what came back, for every result it publishes.' },
]

export function PricingPage() {
  const { user, token, refresh } = useAuth()
  const [plans, setPlans] = useState<Plan[]>(PLANS)
  const [busy, setBusy] = useState<PlanId | null>(null)
  const [error, setError] = useState('')
  const [asked, setAsked] = useState<PlanId | null>(null)

  useEffect(() => {
    // The backend's list wins for prices and limits; our list adds what only the frontend needs.
    api.plans().then((ps) => setPlans(mergePlans(ps)), () => {})
  }, [])

  async function choose(p: Plan) {
    if (p.checkout === 'invoice') return setAsked(asked === p.id ? null : p.id)
    if (!token) return go(p.id === 'free' ? 'check' : 'register')
    setBusy(p.id)
    setError('')
    try {
      await api.choosePlan(token, p.id)
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }

  const currentPrice = user ? monthlyPrice(planById(user.plan)) : null
  // Highlight: the user's own plan; for guests, the plan we recommend in each group.
  const lit = (p: Plan) => (user ? user.plan === p.id : p.id === 'pro' || p.id === 'newsroom')

  function planCard(p: Plan) {
    const current = user?.plan === p.id
    const upgrade = currentPrice !== null && monthlyPrice(p) > currentPrice
    const invoice = p.checkout === 'invoice'
    let label: string
    if (current) label = 'Your current plan'
    else if (busy === p.id) label = 'Switching…'
    else if (invoice) label = p.id === 'school' ? 'Ask for a teacher trial' : 'Talk to us'
    else if (!user) label = p.id === 'free' ? 'Start now, no account needed' : `Sign up for ${p.name}`
    else label = upgrade ? `Upgrade to ${p.name}` : `Switch to ${p.name}`
    const tag = current ? 'Your plan' : !user && lit(p) ? (p.audience === 'organisation' ? 'For most newsrooms' : 'Most popular') : null

    return (
      <div key={p.id} className={`relative flex flex-col rounded-lg bg-white p-6 transition-colors duration-200 ${lit(p) ? 'border-2 border-indigo-600' : 'border border-slate-200 hover:border-slate-400'}`}>
        {tag && (
          <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-semibold text-white">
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
        <p className="mt-1 h-5 text-sm text-slate-500">{p.price_note ?? (p.price_eur === 0 ? 'Free forever' : 'Billed monthly by card')}</p>
        <ul className="mt-5 flex-1 space-y-2 text-sm text-slate-700">
          {p.features.map((f) => (
            <li key={f} className="flex items-start gap-2">
              <Icon name="check" className={`mt-0.5 h-4 w-4 flex-none ${lit(p) ? 'text-indigo-600' : 'text-emerald-600'}`} />
              {f}
            </li>
          ))}
        </ul>
        <Button
          className="mt-6"
          size="lg"
          variant={current ? 'soft' : upgrade || (!user && lit(p)) ? 'primary' : 'secondary'}
          disabled={current || busy !== null}
          onClick={() => void choose(p)}
        >
          {current && <Icon name="check" className="h-4 w-4" />}
          {label}
        </Button>
        {asked === p.id && (
          <p className="mt-3 border-l-4 border-indigo-400 bg-indigo-50 px-3 py-2 text-sm text-indigo-950 motion-safe:animate-fade-in-up">
            {p.name} is set up by our team and billed <b>yearly by invoice</b>
            {p.id === 'school' ? ', after a free trial for your teachers' : ''}. The contact form comes with the next version.
          </p>
        )}
      </div>
    )
  }

  const individuals = plans.filter((p) => p.audience !== 'organisation')
  const organisations = plans.filter((p) => p.audience === 'organisation')

  return (
    <div>
      <HeroTitle className="text-center">{user ? 'Plans and billing' : 'Plans'}</HeroTitle>
      <p className="mx-auto mt-2 max-w-2xl text-center text-lg text-slate-600">
        Free for anyone who wants to check a claim. Paid for teams that have to stand behind the answer.
      </p>
      {USING_FAKE_API && <p className="mt-2 text-center text-xs text-amber-800">Demo: choosing a plan switches it straight away. No payment is taken.</p>}

      <CurrentPlan />

      <section className="mt-12">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
          <h2 className="font-serif text-2xl text-slate-900">For you</h2>
          <p className="text-sm text-slate-500">Use it free in the browser. Go Pro when the daily limit isn’t enough.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {individuals.map(planCard)}
        </div>
      </section>

      <section className="mt-14">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
          <h2 className="font-serif text-2xl text-slate-900">For newsrooms, schools and universities</h2>
          <p className="text-sm text-slate-500">Newsroom monthly by card. Enterprise and Education yearly by invoice.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {organisations.map(planCard)}
        </div>
      </section>

      <div className="mt-4">
        <ErrorText>{error}</ErrorText>
      </div>

      <section className="mt-16 border-t border-slate-200 pt-10">
        <h2 className="font-serif text-2xl text-slate-900">Why you can trust the answer</h2>
        <div className="mt-6 grid gap-x-10 gap-y-6 md:grid-cols-2 lg:grid-cols-4">
          {TRUST.map((t) => (
            <div key={t.title}>
              <p className="font-semibold text-slate-900">{t.title}</p>
              <p className="mt-1 text-slate-600">{t.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 text-sm text-slate-500">Prices are our starting prices and may change after the first pilots.</p>
      </section>
    </div>
  )
}

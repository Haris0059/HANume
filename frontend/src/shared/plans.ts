import type { LimitPeriod, Plan, PlanId, Usage } from './types'

// From docs/business-plan.md (team-log D44 + D45). Prices are the team's starting assumptions, to be tested
// with pilot customers. The pricing page loads GET /api/plans and only falls back to this list; the
// frontend-only fields (audience, checkout, price_unit, price_note) are always taken from here.
// Newsroom's 3,000 checks/month comes from D43/D32: the business plan doesn't restate it (to confirm).
export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    price_eur: 0,
    billing_period: 'month',
    checks_limit: 10,
    image_checks_limit: 3,
    limit_period: 'day',
    reviewer_seats: 0,
    has_review_queue: false,
    audience: 'individual',
    checkout: 'self',
    for_who: 'Everyone, before they share',
    features: ['No account needed', '10 checks a day, 3 of them with images', 'Verdict + the exact source sentence', 'Browser add-on'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price_eur: 4.99,
    billing_period: 'month',
    checks_limit: 300,
    image_checks_limit: null,
    limit_period: 'month',
    reviewer_seats: 0,
    has_review_queue: false,
    audience: 'individual',
    checkout: 'self',
    for_who: 'Freelance journalists, teachers, moderators',
    features: ['Up to 300 checks a month', 'Edited-image findings', 'Check history', 'Everything in Free'],
  },
  {
    id: 'newsroom',
    name: 'Newsroom',
    price_eur: 249,
    billing_period: 'month',
    checks_limit: 3000,
    image_checks_limit: null,
    limit_period: 'month',
    reviewer_seats: 10,
    has_review_queue: true,
    audience: 'organisation',
    checkout: 'self',
    price_note: 'Up to 10 people',
    for_who: 'Newsrooms up to 10 people',
    features: ['Up to 10 seats', 'Shared review queue', 'Edited-image findings', 'Audit log export'],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price_eur: 29,
    billing_period: 'month',
    checks_limit: null,
    image_checks_limit: null,
    limit_period: 'month',
    reviewer_seats: null,
    has_review_queue: true,
    audience: 'organisation',
    checkout: 'invoice',
    price_unit: 'seat',
    price_note: 'Yearly contract, 11+ seats',
    for_who: 'Newsrooms and media groups with 11+ people',
    features: ['Everything in Newsroom', 'Single sign-on', 'Your own source library', 'Priority support'],
  },
  {
    id: 'school',
    name: 'Education',
    price_eur: 499,
    billing_period: 'year',
    checks_limit: null,
    image_checks_limit: null,
    limit_period: 'month',
    reviewer_seats: null,
    has_review_queue: true,
    audience: 'organisation',
    checkout: 'invoice',
    price_note: 'Per school or university faculty',
    for_who: 'Schools and universities',
    features: ['All teachers and staff', 'Free teacher trial first', 'Class history and review queue', '“How we checked it” view for lessons'],
  },
]

export function planById(id: string): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0]
}

/**
 * Combine GET /api/plans with our list. The backend decides prices and limits (it enforces them); the wording
 * (name, for_who, features) and the frontend-only fields come from here, so the page follows the business plan.
 * Plans the backend doesn't have yet (Enterprise is sold by invoice) are still shown, in our order.
 */
export function mergePlans(fromApi: Plan[]): Plan[] {
  const byId = new Map(fromApi.map((p) => [p.id, p]))
  const merged = PLANS.map((ours) => {
    const p = byId.get(ours.id)
    return p ? { ...p, name: ours.name, for_who: ours.for_who, features: ours.features, audience: ours.audience, checkout: ours.checkout, price_unit: ours.price_unit, price_note: ours.price_note } : ours
  })
  const extra = fromApi.filter((p) => !PLANS.some((x) => x.id === p.id)).map((p) => ({ ...p, audience: p.audience ?? ('organisation' as const), checkout: p.checkout ?? ('self' as const) }))
  return [...merged, ...extra]
}

/** Price per month, to compare a yearly plan with monthly ones. Per-seat plans count their minimum of 11 seats. */
export const monthlyPrice = (p: Plan) => (p.price_unit === 'seat' ? p.price_eur * 11 : p.billing_period === 'year' ? p.price_eur / 12 : p.price_eur)

export const priceLabel = (p: Plan) => `€${p.price_eur}`
export const billingLabel = (p: Plan) => (p.price_unit === 'seat' ? ' / seat / month' : p.billing_period === 'year' ? ' / year' : ' / month')

/** The plan an individual on `id` would upgrade to, or null. Organisations buy through the pricing page. */
export const nextPlanFor = (id: PlanId): Plan | null => (id === 'free' ? planById('pro') : null)

/** "today" or "this month": the window a plan's limit counts in. */
export const periodWord = (period: LimitPeriod) => (period === 'day' ? 'today' : 'this month')
export const usagePeriod = (u: Usage) => u.period ?? planById(u.plan).limit_period

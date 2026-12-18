import type { LimitPeriod, Plan, Usage } from './types'

// Same list as the backend's plans table (db/init/003_seed_app.sql), from docs/pricing.md (D20, D21).
// Prices and limits are team assumptions. The pricing page loads GET /api/plans and only falls back to this.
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
    for_who: 'Everyday users: try it out',
    features: ['No account needed', '10 checks a day', '3 image checks a day', 'Verdict + exact source sentence', 'Browser extension'],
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
    for_who: 'Everyday users who check often',
    features: ['300 checks a month', 'Image findings', 'History'],
  },
  {
    id: 'newsroom',
    name: 'Newsroom',
    price_eur: 249,
    billing_period: 'month',
    checks_limit: 3000,
    image_checks_limit: null,
    limit_period: 'month',
    reviewer_seats: 5,
    has_review_queue: true,
    for_who: 'Newsrooms and fact-check desks',
    features: ['3,000 checks a month', '5 seats', 'Review queue for editors', 'Reviewer role'],
  },
  {
    id: 'school',
    name: 'School',
    price_eur: 390,
    billing_period: 'year',
    checks_limit: null,
    image_checks_limit: null,
    limit_period: 'month',
    reviewer_seats: null,
    has_review_queue: true,
    for_who: 'Schools: one licence for all teachers',
    features: ['Yearly site licence', 'All teachers', 'Review queue for teachers', 'Teacher trial first'],
  },
]

export function planById(id: string): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0]
}

/** Price per month, to compare a yearly plan with monthly ones. */
export const monthlyPrice = (p: Plan) => (p.billing_period === 'year' ? p.price_eur / 12 : p.price_eur)

export const priceLabel = (p: Plan) => `€${p.price_eur}`
export const billingLabel = (p: Plan) => (p.billing_period === 'year' ? ' / year' : ' / month')

/** "today" or "this month": the window a plan's limit counts in. */
export const periodWord = (period: LimitPeriod) => (period === 'day' ? 'today' : 'this month')
export const usagePeriod = (u: Usage) => u.period ?? planById(u.plan).limit_period

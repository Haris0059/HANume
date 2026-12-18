import type { Plan } from './types'

// PLACEHOLDER pricing: names, prices and limits still need the team's sign-off (see docs/team-log.md).
// Change them here only; the pricing page and the fake API both read this list.
export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    price_eur_month: 0,
    checks_limit: 20,
    for_who: 'Readers, pupils: try it out',
    features: ['No account needed', '20 checks a month', 'Text and image checks', 'Browser extension'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price_eur_month: 9,
    checks_limit: 500,
    for_who: 'Teachers, community moderators',
    features: ['500 checks a month', 'Edited-screenshot check', 'Full history'],
  },
  {
    id: 'newsroom',
    name: 'Newsroom',
    price_eur_month: 49,
    checks_limit: null,
    for_who: 'Newsrooms and fact-check desks',
    features: ['Unlimited checks', 'Review queue for editors', 'Reviewer role', 'Everything in Pro'],
  },
]

export function planById(id: string): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0]
}

import type { Usage } from '../types'
import { billingLabel, nextPlanFor, periodWord, planById, priceLabel, usagePeriod } from '../plans'
import { Button, Icon } from './ui'

/** Plan + checks used in the plan's period, with an upgrade offer underneath. Used in the side panel. */
export function UsageMeter({ usage, guest, onUpgrade }: { usage: Usage; guest: boolean; onUpgrade?: () => void }) {
  const plan = planById(usage.plan)
  const limit = usage.checks_limit
  const pct = limit ? Math.min(100, (usage.checks_used / limit) * 100) : 0
  const left = limit === null ? null : Math.max(0, limit - usage.checks_used)
  const bar = left === 0 ? 'bg-red-500' : pct >= 80 ? 'bg-amber-500' : 'bg-gradient-to-r from-indigo-500 to-violet-500'
  const when = periodWord(usagePeriod(usage))
  // Only individuals get an upgrade offer here (Free → Pro); organisations buy on the pricing page.
  const next = nextPlanFor(usage.plan)
  const pitch = next && `${next.name}: up to ${next.checks_limit} checks a month, images included, for ${priceLabel(next)}${billingLabel(next)}`
  const imgLimit = usage.image_checks_limit ?? plan.image_checks_limit
  const imgUsed = usage.image_checks_used ?? 0

  return (
    <div className="border-b border-slate-200">
      <div className="bg-slate-50 px-4 py-3">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="truncate">
            <span className="font-semibold text-slate-900">{plan.name} plan</span>
            {guest && <span className="text-slate-500"> · no account</span>}
          </span>
          <span className="flex-none tabular-nums text-slate-500">
            {limit === null ? `${usage.checks_used} ${when}` : `${usage.checks_used} / ${limit}`}
          </span>
        </div>
        {limit !== null ? (
          <>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
              <div className={`h-full rounded-full transition-all duration-500 ${bar}`} style={{ width: `${Math.max(pct, 3)}%` }} />
            </div>
            <p className={`mt-1.5 flex justify-between gap-2 text-xs ${left === 0 ? 'font-medium text-red-600' : 'text-slate-500'}`}>
              <span>{left === 0 ? `No checks left ${when}` : `${left} check${left === 1 ? '' : 's'} left ${when}`}</span>
              {imgLimit != null && (
                <span className={imgUsed >= imgLimit ? 'font-medium text-red-600' : ''}>
                  Images {imgUsed}/{imgLimit}
                </span>
              )}
            </p>
          </>
        ) : (
          <p className="mt-1 text-xs text-slate-500">No check limit on this plan</p>
        )}
      </div>
      {onUpgrade && next && (
        <div className="flex items-center gap-3 border-t border-violet-100 bg-gradient-to-r from-indigo-50 via-violet-50 to-fuchsia-50 px-4 py-2.5">
          <Icon name="sparkle" className="h-5 w-5 flex-none text-violet-600" />
          <p className="min-w-0 flex-1 text-xs font-medium text-violet-950">{pitch}</p>
          <Button variant="upgrade" size="sm" className="flex-none !px-3 duration-500" onClick={onUpgrade}>
            Upgrade
          </Button>
        </div>
      )}
    </div>
  )
}

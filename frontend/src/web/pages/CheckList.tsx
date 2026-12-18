import { VerdictBadge, VerdictIcon } from '../../shared/components/ResultCard'
import type { CheckResult } from '../../shared/types'

function when(iso: string) {
  return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function CheckList({ checks, hrefFor, selectedId, compact = false }: { checks: CheckResult[]; hrefFor: (c: CheckResult) => string; selectedId?: number; compact?: boolean }) {
  return (
    <ul className="divide-y divide-slate-200 border-y border-slate-200">
      {checks.map((c) => {
        const title = c.input_text || c.claims[0]?.claim || 'Image without text'
        const quote = c.claims.flatMap((x) => x.evidence).find((e) => e.counted)
        const status = c.review ? 'Reviewed' : c.needs_review ? 'Waiting for review' : null
        return (
          <li key={c.id}>
            <a
              href={hrefFor(c)}
              className={`group -mx-3 flex items-center gap-4 rounded-lg px-3 transition duration-200 active:duration-100 motion-safe:active:scale-[0.99] hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none ${compact ? 'py-3.5' : 'py-4'} ${
                selectedId === c.id ? 'bg-indigo-50 hover:bg-indigo-50' : ''
              }`}
            >
              <VerdictIcon verdict={c.verdict} />
              {c.image_url && <img src={c.image_url} alt="" className="h-12 w-12 flex-none rounded-lg border border-slate-200 object-cover" />}
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 font-medium text-slate-900">{title}</p>
                {!compact && quote && (
                  <p className="mt-0.5 truncate text-sm text-slate-500">
                    {quote.source.publisher}: “{quote.quote}”
                  </p>
                )}
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-slate-500">
                  <span>{when(c.created_at)}</span>
                  {c.claims.length > 1 && <span>· {c.claims.length} claims</span>}
                  {c.image_findings.length > 0 && <span className="font-medium text-orange-700">· image edited</span>}
                  {status && (
                    <span className={`rounded-full px-2 py-px text-xs font-medium ${c.review ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-800'}`}>{status}</span>
                  )}
                </p>
              </div>
              <VerdictBadge verdict={c.verdict} />
              <span className="text-xl text-slate-300 transition-all duration-200 group-hover:text-slate-500 motion-safe:group-hover:translate-x-0.5" aria-hidden="true">
                ›
              </span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}

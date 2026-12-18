import { useEffect, useMemo, useState } from 'react'
import { api } from '../../shared/api'
import { useAuth } from '../../shared/auth'
import { verdictLabel } from '../../shared/components/ResultCard'
import { ButtonLink, ErrorText, PageTitle, Spinner } from '../../shared/components/ui'
import type { CheckResult, Verdict } from '../../shared/types'
import { CheckList } from './CheckList'

type Filter = 'all' | Verdict | 'review'
const FILTERS: Filter[] = ['all', 'supported', 'contradicted', 'mixed', 'no_evidence', 'review']

function Stat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-1 text-3xl font-bold tabular-nums ${tone}`}>{value}</p>
    </div>
  )
}

export function HistoryPage() {
  const { token } = useAuth()
  const [checks, setChecks] = useState<CheckResult[] | null>(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')

  useEffect(() => {
    if (token) api.listChecks(token).then(setChecks, (e: Error) => setError(e.message))
  }, [token])

  const count = (f: Filter) => (checks ?? []).filter((c) => (f === 'all' ? true : f === 'review' ? c.needs_review && !c.review : c.verdict === f)).length
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (checks ?? []).filter(
      (c) =>
        (filter === 'all' || (filter === 'review' ? c.needs_review && !c.review : c.verdict === filter)) &&
        (!needle || [c.input_text, ...c.claims.map((x) => x.claim)].some((t) => t?.toLowerCase().includes(needle))),
    )
  }, [checks, filter, q])

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageTitle sub="Every check you ran, newest first.">Your checks</PageTitle>
        <ButtonLink href="#/check" size="lg">
          + New check
        </ButtonLink>
      </div>
      <ErrorText>{error}</ErrorText>
      {!checks ? (
        !error && <Spinner />
      ) : checks.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-slate-300 px-6 py-16 text-center">
          <p className="text-lg font-semibold text-slate-900">No checks yet</p>
          <p className="mt-1 text-slate-600">Your checks show up here, with their verdict and sources.</p>
          <ButtonLink href="#/check" className="mt-5">
            Run your first check
          </ButtonLink>
        </div>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="Checks" value={checks.length} tone="text-slate-900" />
            <Stat label="Supported" value={count('supported')} tone="text-emerald-600" />
            <Stat label="Contradicted" value={count('contradicted')} tone="text-red-600" />
            <Stat label="Waiting for review" value={count('review')} tone="text-amber-600" />
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-all duration-200 ${
                    filter === f ? 'bg-slate-900 text-white shadow' : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {f === 'all' ? 'All' : f === 'review' ? 'Waiting for review' : verdictLabel(f)}
                  <span className={`ml-1.5 tabular-nums ${filter === f ? 'text-white/70' : 'text-slate-400'}`}>{count(f)}</span>
                </button>
              ))}
            </div>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search your checks…"
              className="ml-auto w-full rounded-lg border border-slate-300 px-3.5 py-2 transition-shadow duration-200 hover:border-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100 sm:w-72"
            />
          </div>

          {shown.length === 0 ? (
            <p className="rounded-xl bg-white px-5 py-8 text-center text-slate-500 ring-1 ring-slate-200">No checks match.</p>
          ) : (
            <CheckList checks={shown} hrefFor={(c) => `#/checks/${c.id}`} />
          )}
        </>
      )}
    </div>
  )
}

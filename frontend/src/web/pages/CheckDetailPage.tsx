import { useEffect, useState, type ReactNode } from 'react'
import { api } from '../../shared/api'
import { useAuth } from '../../shared/auth'
import { ResultCard, reviewLabel } from '../../shared/components/ResultCard'
import { ButtonLink, ErrorText, PageTitle, Spinner } from '../../shared/components/ui'
import type { CheckResult } from '../../shared/types'

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2.5 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-900">{children}</dd>
    </div>
  )
}

export function CheckDetailPage({ id }: { id: number }) {
  const { token } = useAuth()
  const [check, setCheck] = useState<CheckResult | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (token) api.getCheck(token, id).then(setCheck, (e: Error) => setError(e.message))
  }, [token, id])

  return (
    <div>
      <a href="#/history" className="text-sm font-medium text-indigo-600 underline-offset-4 transition-colors hover:text-indigo-500 hover:underline">
        ← All checks
      </a>
      <div className="mt-2" />
      <PageTitle>Check #{id}</PageTitle>
      <ErrorText>{error}</ErrorText>
      {!check ? (
        !error && <Spinner />
      ) : (
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_320px] lg:gap-0">
          <div className="lg:pr-10">
            <ResultCard result={check} />
          </div>
          <aside className="space-y-8 border-t border-slate-200 pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            {check.input_text && (
              <section>
                <h2 className="mb-2 border-b border-slate-200 pb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">What was checked</h2>
                <p className="font-serif text-lg text-slate-900">“{check.input_text}”</p>
              </section>
            )}
            <section>
              <h2 className="border-b border-slate-200 pb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Details</h2>
              <dl className="divide-y divide-slate-100">
                <Row label="Checked">{new Date(check.created_at).toLocaleString()}</Row>
                <Row label="Claims">{check.claims.length}</Row>
                <Row label="Sources cited">{new Set(check.claims.flatMap((c) => c.evidence.map((e) => e.source.source_id))).size}</Row>
                <Row label="Status">{check.review ? reviewLabel(check.review.decision) : check.needs_review ? 'Waiting for review' : 'Done'}</Row>
              </dl>
            </section>
            <ButtonLink href="#/check" variant="secondary" size="lg" className="w-full">
              + New check
            </ButtonLink>
          </aside>
        </div>
      )}
    </div>
  )
}

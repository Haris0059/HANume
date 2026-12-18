import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api } from '../../shared/api'
import { emitChecksChanged } from '../../shared/events'
import { useAuth } from '../../shared/auth'
import { ResultCard } from '../../shared/components/ResultCard'
import { Button, ErrorText, PageTitle, Spinner } from '../../shared/components/ui'
import type { CheckResult, ReviewDecision } from '../../shared/types'
import { go } from '../router'
import { CheckList } from './CheckList'

const DECISIONS: { id: ReviewDecision; label: string }[] = [
  { id: 'confirm', label: 'Confirm the verdict' },
  { id: 'change_verdict', label: 'Change the verdict (explain in the note)' },
  { id: 'send_to_reporter', label: 'Send to a reporter' },
]

export function ReviewQueuePage({ selectedId }: { selectedId?: number }) {
  const { token, user } = useAuth()
  const [queue, setQueue] = useState<CheckResult[] | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    if (token) api.listChecks(token, { needs_review: true }).then(setQueue, (e: Error) => setError(e.message))
  }, [token])
  useEffect(load, [load])

  if (user?.role !== 'reviewer')
    return (
      <p className="text-sm text-slate-600">
        The review queue is for reviewers on the Newsroom, Enterprise and Education plans. <a href="#/pricing" className="text-indigo-600 underline-offset-4 decoration-indigo-300 transition-colors duration-200 hover:text-indigo-500 hover:underline">See plans</a>
      </p>
    )

  const selected = queue?.find((c) => c.id === selectedId)
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[5fr_6fr] lg:gap-0">
      <div className="lg:pr-10">
        <PageTitle sub="Checks the system could not settle alone. A person decides.">Review queue</PageTitle>
        <ErrorText>{error}</ErrorText>
        {!queue ? (
          !error && <Spinner />
        ) : queue.length === 0 ? (
          <p className="text-sm text-slate-500">Nothing waiting for review.</p>
        ) : (
          <CheckList compact checks={queue} hrefFor={(c) => `#/review/${c.id}`} selectedId={selectedId} />
        )}
      </div>
      <div>
        {selected ? (
          <div className="space-y-5 border-t border-slate-200 pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            {selected.input_text && <p className="font-serif text-lg text-slate-900">“{selected.input_text}”</p>}
            <ResultCard result={selected} />
            <ReviewForm
              check={selected}
              onDone={() => {
                go('review')
                load()
              }}
            />
          </div>
        ) : (
          queue && queue.length > 0 && <p className="pt-10 text-sm text-slate-500">Pick a check on the left.</p>
        )}
      </div>
    </div>
  )
}

function ReviewForm({ check, onDone }: { check: CheckResult; onDone: () => void }) {
  const { token } = useAuth()
  const [decision, setDecision] = useState<ReviewDecision>('confirm')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!token) return
    setBusy(true)
    setError('')
    try {
      await api.review(token, check.id, decision, note.trim())
      emitChecksChanged()
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 border-t border-slate-200 pt-4">
      <p className="text-sm font-semibold">Your decision</p>
      {DECISIONS.map((d) => (
        <label
          key={d.id}
          className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors duration-200 ${decision === d.id ? 'border-indigo-500 bg-indigo-50 text-indigo-900' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}
        >
          <input type="radio" name="decision" className="accent-indigo-600" checked={decision === d.id} onChange={() => setDecision(d.id)} />
          {d.label}
        </label>
      ))}
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        required={decision === 'change_verdict'}
        rows={2}
        placeholder="Note (why, which source, what the reporter should look at)"
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm transition-shadow duration-200 hover:border-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100"
      />
      <ErrorText>{error}</ErrorText>
      <Button type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Save decision'}
      </Button>
    </form>
  )
}

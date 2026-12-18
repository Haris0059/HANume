import { useState } from 'react'
import { useAuth } from '../../shared/auth'
import { CheckedResults } from '../../shared/components/CheckedResults'
import { CheckForm, type Checked, type Prefill } from '../../shared/components/CheckForm'
import { Card, PageTitle } from '../../shared/components/ui'
import { go } from '../router'

// Claims from data/sample-pack/claims.csv, to try the product with one click.
const EXAMPLES = [
  'Bus fares are going up 40% in January!!',
  'The council voted for 12 electric buses and free bus travel for students.',
  'The Water Board will cut water every night from January.',
  'Flu jabs are free for over-65s this winter.',
  'The new bridge opens on 04/03.',
]

const STEPS = [
  { n: '1', title: 'Paste or drop', text: 'A claim, a quote, a message from a group chat, or a screenshot.' },
  { n: '2', title: 'We search the sources', text: 'Only what public bodies and news outlets actually published. No guessing.' },
  { n: '3', title: 'You get the proof', text: 'A verdict with the exact source sentence, or an honest “no evidence”.' },
]

export function NewCheckPage() {
  const { user } = useAuth()
  const [results, setResults] = useState<Checked[]>([])
  const [prefill, setPrefill] = useState<Prefill>()

  return (
    <div>
      {!user && (
        <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-indigo-50 px-5 py-3 ring-1 ring-inset ring-indigo-200">
          <p className="flex-1 text-indigo-950">
            You are on the <b>Free plan</b> without an account. Sign up to keep your history and to upgrade.
          </p>
          <a href="#/register" className="font-semibold text-indigo-700 underline-offset-4 transition-colors hover:text-indigo-500 hover:underline">
            Sign up free →
          </a>
        </div>
      )}
      <PageTitle sub="Paste a claim or quote, or add a screenshot. You get the verdict and the exact source sentence.">New check</PageTitle>

      <div className="grid items-start gap-6 lg:grid-cols-[5fr_7fr]">
        {/* Left: the form, plus examples to try */}
        <div className="space-y-6">
          <Card className="p-5">
            <CheckForm large onResults={setResults} onUpgrade={() => go('pricing')} prefill={prefill} />
          </Card>
          <Card className="p-5">
            <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Try an example</p>
            <ul className="space-y-1.5">
              {EXAMPLES.map((t) => (
                <li key={t}>
                  <button
                    onClick={() => setPrefill({ text: t, nonce: Date.now() })}
                    className="group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-slate-700 transition-colors duration-200 hover:bg-indigo-50 hover:text-indigo-900"
                  >
                    <span className="flex-1">“{t}”</span>
                    <span className="text-slate-300 transition-all duration-200 group-hover:text-indigo-500 motion-safe:group-hover:translate-x-0.5">→</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Right: the result, or how it works while there is none */}
        {results.length > 0 ? (
          <CheckedResults items={results} cardClass="rounded-xl border border-slate-200 bg-white p-6 shadow-sm" />
        ) : (
          <Card className="p-8">
            <p className="text-lg font-semibold text-slate-900">How it works</p>
            <ol className="mt-6 space-y-6">
              {STEPS.map((s) => (
                <li key={s.n} className="flex gap-4">
                  <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-indigo-600 text-base font-bold text-white shadow-md shadow-indigo-600/30">
                    {s.n}
                  </span>
                  <div>
                    <p className="font-semibold text-slate-900">{s.title}</p>
                    <p className="text-slate-600">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {[
                ['bg-emerald-600', 'Supported', 'a source says the same'],
                ['bg-red-600', 'Contradicted', 'a source says otherwise'],
                ['bg-amber-500', 'Partly true', 'some parts check out, others not'],
                ['bg-slate-500', 'No evidence', 'nothing published either way'],
              ].map(([c, l, d]) => (
                <div key={l} className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2.5">
                  <span className={`h-3 w-3 flex-none rounded-full ${c}`} />
                  <p className="text-sm">
                    <span className="font-semibold text-slate-900">{l}</span> <span className="text-slate-600">· {d}</span>
                  </p>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}

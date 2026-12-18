import { useState } from 'react'
import { useAuth } from '../../shared/auth'
import { CheckedResults } from '../../shared/components/CheckedResults'
import { CheckForm, type Checked, type Prefill } from '../../shared/components/CheckForm'
import { PageTitle } from '../../shared/components/ui'
import { go } from '../router'

// Claims from data/sample-pack/claims.csv, to try the product with one click.
const EXAMPLES = [
  'Bus fares are going up 40% in January!!',
  'The council voted for 12 electric buses and free bus travel for students.',
  'The Water Board will cut water every night from January.',
  'Flu jabs are free for over-65s this winter.',
  'The new bridge opens on 04/03.',
]

// The four steps from docs/business-plan.md ("Product").
const STEPS = [
  { n: '1', title: 'We read the claim', text: 'From your text, or from the words inside a screenshot.' },
  { n: '2', title: 'We find the exact sentence', text: 'In what public bodies and news outlets published, the sentence that supports or contradicts it.' },
  { n: '3', title: 'We compare the screenshot', text: 'Parts that differ from the published original are marked, so an edited number stands out.' },
  { n: '4', title: 'Or we say “no evidence”', text: 'When we can’t back up a verdict, a person takes a look. We don’t guess.' },
]

export function NewCheckPage() {
  const { user } = useAuth()
  const [results, setResults] = useState<Checked[]>([])
  const [prefill, setPrefill] = useState<Prefill>()

  return (
    <div>
      {!user && (
        <div className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-l-4 border-indigo-500 bg-indigo-50 px-5 py-3">
          <p className="flex-1 text-indigo-950">
            You are on the <b>Free plan</b> without an account: 10 checks a day, 3 of them with images. Sign up to keep your history.
          </p>
          <a href="#/register" className="font-semibold text-indigo-700 underline-offset-4 transition-colors hover:text-indigo-500 hover:underline">
            Sign up free →
          </a>
        </div>
      )}
      <PageTitle sub="Paste a claim or quote, or add screenshots. You get the verdict and the exact source sentence.">New check</PageTitle>

      <div className="grid items-start gap-10 lg:grid-cols-[5fr_7fr] lg:gap-0">
        {/* Left: the form, plus examples to try */}
        <div className="space-y-10 lg:pr-10">
          <CheckForm large onResults={setResults} onUpgrade={() => go('pricing')} prefill={prefill} />
          <section>
            <h2 className="border-b border-slate-200 pb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Try an example</h2>
            <ul className="divide-y divide-slate-100">
              {EXAMPLES.map((t) => (
                <li key={t}>
                  <button
                    onClick={() => setPrefill({ text: t, nonce: Date.now() })}
                    className="group flex w-full items-center gap-3 py-2.5 text-left text-slate-700 transition-colors duration-200 hover:text-indigo-700"
                  >
                    <span className="flex-1 underline-offset-4 group-hover:underline">“{t}”</span>
                    <span className="text-slate-300 transition-all duration-200 group-hover:text-indigo-500 motion-safe:group-hover:translate-x-0.5">→</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Right: the result, or how it works while there is none */}
        <div className="border-t border-slate-200 pt-10 lg:min-h-full lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
          {results.length > 0 ? (
            <CheckedResults items={results} />
          ) : (
            <section>
              <h2 className="font-serif text-2xl text-slate-900">How it works</h2>
              <ol className="mt-6 space-y-6">
                {STEPS.map((s) => (
                  <li key={s.n} className="flex gap-4">
                    <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full border-2 border-indigo-600 text-base font-bold text-indigo-700">{s.n}</span>
                    <div>
                      <p className="font-semibold text-slate-900">{s.title}</p>
                      <p className="text-slate-600">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <h3 className="mt-10 border-b border-slate-200 pb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">What the verdicts mean</h3>
              <dl className="mt-1 grid gap-x-8 sm:grid-cols-2">
                {[
                  ['bg-emerald-600', 'Supported', 'a source says the same'],
                  ['bg-red-600', 'Contradicted', 'a source says otherwise'],
                  ['bg-amber-500', 'Partly true', 'some parts check out, others not'],
                  ['bg-slate-500', 'No evidence', 'nothing published either way'],
                ].map(([c, l, d]) => (
                  <div key={l} className="flex items-center gap-3 border-b border-slate-100 py-2.5">
                    <span className={`h-2.5 w-2.5 flex-none rounded-full ${c}`} />
                    <div className="text-sm">
                      <dt className="inline font-semibold text-slate-900">{l}</dt> <dd className="inline text-slate-600">· {d}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

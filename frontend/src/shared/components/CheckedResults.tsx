import type { Checked } from './CheckForm'
import { ResultCard } from './ResultCard'
import { eyebrowClass } from './ui'

/** One or more results (text and each image are checked separately), one section each, with a label. */
export function CheckedResults({ items }: { items: Checked[] }) {
  return (
    <div className="divide-y divide-slate-200">
      {items.map(({ label, result }) => (
        <section key={result.id} className="py-6 first:pt-0 last:pb-0">
          {label && (
            <h3 className="mb-3 flex items-baseline gap-2">
              <span className={`${eyebrowClass} flex-none text-slate-900`}>{label}</span>
              {label === 'Your text' && result.input_text && <span className="truncate text-sm text-slate-500">“{result.input_text}”</span>}
            </h3>
          )}
          <ResultCard result={result} />
        </section>
      ))}
    </div>
  )
}

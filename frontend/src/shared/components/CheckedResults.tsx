import type { Checked } from './CheckForm'
import { ResultCard } from './ResultCard'

/** One or two results (text and image checked separately), each in its own card with a label. */
export function CheckedResults({ items, cardClass }: { items: Checked[]; cardClass: string }) {
  return (
    <div className="space-y-4">
      {items.map(({ part, result }) => (
        <div key={result.id} className={cardClass}>
          {part && (
            <div className="mb-3 flex items-center gap-2">
              <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-semibold text-white">{part === 'text' ? 'Your text' : 'Your image'}</span>
              {part === 'text' && result.input_text && <span className="truncate text-xs text-slate-500">“{result.input_text}”</span>}
            </div>
          )}
          <ResultCard result={result} />
        </div>
      ))}
    </div>
  )
}

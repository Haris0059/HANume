import { LoginForm } from '../../shared/components/LoginForm'
import { HeroTitle, Icon } from '../../shared/components/ui'

export function LoginPage({ initialMode, reason }: { initialMode: 'login' | 'register'; reason?: string }) {
  return (
    <div className="grid items-center gap-10 md:grid-cols-2">
      <div>
        <HeroTitle>Before you share it, see the sentence it came from.</HeroTitle>
        <p className="mt-3 font-serif text-xl text-slate-700">…or learn that there isn’t one.</p>
        <p className="mt-4 text-base text-slate-600">
          FactCheck checks claims, quotes and screenshots against what public bodies and news outlets actually published. Made for newsrooms,
          teachers and community moderators, and free for anyone who wants to check a claim.
        </p>
        <ul className="mt-6 space-y-2.5 text-slate-700">
          {[
            ['The exact source sentence', 'Every verdict links to the sentence it rests on.'],
            ['Edited screenshots', 'We mark the parts that differ from the published original.'],
            ['It can’t invent a source', 'The AI only points to a sentence; the quote comes from our library.'],
            ['No guessing', 'When nothing backs it up, we say “no evidence” and a person takes a look.'],
          ].map(([t, d]) => (
            <li key={t} className="flex gap-3">
              <Icon name="check" className="mt-1 h-4 w-4 flex-none text-emerald-600" />
              <span>
                <b className="font-semibold text-slate-900">{t}.</b> {d}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-slate-600">
          No account needed for the Free plan:{' '}
          <a href="#/check" className="font-medium text-indigo-600 underline-offset-4 decoration-indigo-300 transition-colors duration-200 hover:text-indigo-500 hover:underline">
            start checking now →
          </a>
        </p>
      </div>
      <div className="mx-auto w-full max-w-sm rounded-lg border border-slate-200 p-8">
        {reason && <p className="mb-4 border-l-4 border-indigo-400 bg-indigo-50 px-3 py-2 text-sm text-indigo-900">{reason}</p>}
        <LoginForm key={initialMode} initialMode={initialMode} />
      </div>
    </div>
  )
}

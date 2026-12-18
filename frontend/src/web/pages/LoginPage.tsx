import { LoginForm } from '../../shared/components/LoginForm'
import { Card, HeroTitle } from '../../shared/components/ui'

export function LoginPage({ initialMode, reason }: { initialMode: 'login' | 'register'; reason?: string }) {
  return (
    <div className="grid items-center gap-10 md:grid-cols-2">
      <div>
        <HeroTitle>Check it before you share it.</HeroTitle>
        <p className="mt-3 text-base text-slate-600">
          FactCheck checks claims, quotes and screenshots against what public bodies and news outlets actually published. You get the exact
          source sentence, or an honest “no evidence”, never a guess.
        </p>
        <ul className="mt-4 space-y-1 text-sm text-slate-700">
          <li>✓ Verdict with the exact source sentence</li>
          <li>✓ Finds edited screenshots and altered quotes</li>
          <li>✓ Unclear cases go to a person</li>
        </ul>
        <p className="mt-4 text-sm text-slate-600">
          No account needed for the Free plan:{' '}
          <a href="#/check" className="font-medium text-indigo-600 underline-offset-4 decoration-indigo-300 transition-colors duration-200 hover:text-indigo-500 hover:underline">
            start checking now →
          </a>
        </p>
      </div>
      <Card className="mx-auto w-full max-w-sm p-6">
        {reason && <p className="mb-4 rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-900">{reason}</p>}
        <LoginForm key={initialMode} initialMode={initialMode} />
      </Card>
    </div>
  )
}

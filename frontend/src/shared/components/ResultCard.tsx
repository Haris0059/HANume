import { useState, type ReactNode } from 'react'
import { Icon as UiIcon } from './ui'
import type { CheckResult, Claim, Evidence, Verdict } from '../types'

// One colour per verdict, used everywhere (stamp, badges, claim bars, history list):
// green = confirmed by a source, red = a source says otherwise, amber = partly, grey = nothing found.
// `headline` is how a fact-checker would say it out loud; `label` is the short name for badges and filters.
interface VerdictStyle {
  label: string
  headline: string
  help: string
  solid: string
  paper: string
  ink: string
  stamp: string
  rule: string
  accent: string
  quote: string
  badge: string
  bar: string
  icon: ReactNode
}
const VERDICT: Record<Verdict, VerdictStyle> = {
  supported: {
    label: 'Supported',
    headline: 'This checks out.',
    help: 'A published source says the same thing.',
    solid: 'bg-emerald-600',
    paper: 'bg-emerald-50 border-emerald-500',
    ink: 'text-emerald-950',
    stamp: 'border-emerald-600 text-emerald-700',
    rule: 'border-emerald-300',
    accent: 'text-emerald-700',
    quote: 'border-emerald-500',
    badge: 'bg-emerald-100 text-emerald-800 ring-emerald-300',
    bar: 'border-emerald-500',
    icon: <path d="m6 12.5 4 4 8-9" />,
  },
  contradicted: {
    label: 'Contradicted',
    headline: 'That’s not what the source says.',
    help: 'A published source says something different.',
    solid: 'bg-red-600',
    paper: 'bg-red-50 border-red-500',
    ink: 'text-red-950',
    stamp: 'border-red-600 text-red-700',
    rule: 'border-red-300',
    accent: 'text-red-700',
    quote: 'border-red-500',
    badge: 'bg-red-100 text-red-800 ring-red-300',
    bar: 'border-red-500',
    icon: <path d="M7 7l10 10M17 7 7 17" />,
  },
  mixed: {
    label: 'Partly true',
    headline: 'Partly right, partly wrong.',
    help: 'Some of it holds up, some of it doesn’t. See each claim below.',
    solid: 'bg-amber-500',
    paper: 'bg-amber-50 border-amber-500',
    ink: 'text-amber-950',
    stamp: 'border-amber-600 text-amber-700',
    rule: 'border-amber-300',
    accent: 'text-amber-700',
    quote: 'border-amber-500',
    badge: 'bg-amber-100 text-amber-900 ring-amber-300',
    bar: 'border-amber-500',
    icon: <path d="M6 12h12" />,
  },
  no_evidence: {
    label: 'No evidence',
    headline: 'We couldn’t find this on record.',
    help: 'No published source confirms or denies it, so we won’t guess.',
    solid: 'bg-slate-500',
    paper: 'bg-slate-100 border-slate-400',
    ink: 'text-slate-900',
    stamp: 'border-slate-500 text-slate-600',
    rule: 'border-slate-300',
    accent: 'text-slate-600',
    quote: 'border-slate-400',
    badge: 'bg-slate-100 text-slate-700 ring-slate-300',
    bar: 'border-slate-400',
    icon: <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01" />,
  },
}

export const verdictBar = (v: Verdict) => VERDICT[v].bar
export const verdictLabel = (v: Verdict) => VERDICT[v].label

/** Round coloured icon for a verdict (history rows). */
export function VerdictIcon({ verdict, className = 'h-10 w-10' }: { verdict: Verdict; className?: string }) {
  const v = VERDICT[verdict]
  return (
    <span className={`flex flex-none items-center justify-center rounded-full text-white shadow-sm ${v.solid} ${className}`}>
      <Icon className="h-5 w-5">{v.icon}</Icon>
    </span>
  )
}

function Icon({ children, className = 'h-4 w-4' }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  const v = VERDICT[verdict]
  return (
    <span className={`inline-flex flex-none items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${v.badge}`}>
      <Icon className="h-3 w-3">{v.icon}</Icon>
      {v.label}
    </span>
  )
}

/** Plain-text summary for "Copy result": only data from the result, nothing added. */
function summaryText(r: CheckResult): string {
  const lines = [`FactCheck verdict: ${VERDICT[r.verdict].label}`]
  for (const c of r.claims) {
    lines.push('', `Claim: ${c.claim} (${VERDICT[c.verdict].label})`)
    for (const e of c.evidence.filter((x) => x.counted))
      lines.push(`- ${e.source.publisher}, ${e.source.published_at}: "${e.quote}" ${e.source.url}`)
  }
  if (r.needs_review && !r.review) lines.push('', 'Waiting for review by a person.')
  return lines.join('\n')
}

function CopyButton({ result }: { result: CheckResult }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    await navigator.clipboard.writeText(summaryText(result))
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  return (
    <button
      onClick={() => void copy()}
      className="inline-flex items-center gap-1.5 rounded-lg bg-white/70 px-2.5 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-300 transition-all duration-200 hover:bg-white hover:text-slate-900 hover:shadow-sm motion-safe:active:scale-95"
    >
      <UiIcon name={copied ? 'check' : 'copy'} className="h-3.5 w-3.5" />
      {copied ? 'Copied' : 'Copy result'}
    </button>
  )
}

/** An ink stamp, like the ones on a checked page in a newsroom. */
function Stamp({ verdict }: { verdict: Verdict }) {
  const v = VERDICT[verdict]
  return (
    <span
      aria-hidden="true"
      className={`inline-block flex-none -rotate-6 select-none rounded-md border-[3px] border-double bg-white/40 px-2.5 py-1 text-sm font-black uppercase tracking-[0.15em] opacity-90 mix-blend-multiply motion-safe:animate-stamp ${v.stamp}`}
    >
      {v.label}
    </span>
  )
}

function VerdictBanner({ result }: { result: CheckResult }) {
  const v = VERDICT[result.verdict]
  const ev = result.claims.flatMap((c) => c.evidence)
  const verified = new Set(ev.filter((e) => e.counted).map((e) => e.source.source_id)).size
  const notCounted = new Set(ev.filter((e) => !e.counted).map((e) => e.source.source_id)).size
  const checkedOn = new Date(result.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
  const facts = [
    verified ? `Checked against ${verified} verified source${verified === 1 ? '' : 's'}` : 'No verified source found',
    notCounted && `${notCounted} not counted`,
    checkedOn,
  ].filter(Boolean)
  return (
    <section className={`rounded-md border-t-4 px-5 pb-3.5 pt-4 ${v.paper}`} aria-label={`Verdict: ${v.label}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Our verdict</p>
        <Stamp verdict={result.verdict} />
      </div>
      <h3 className={`mt-2 font-serif text-2xl leading-tight ${v.ink}`}>{v.headline}</h3>
      <p className="mt-1.5 text-sm text-slate-600">{v.help}</p>
      <div className={`mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-dashed pt-3 ${v.rule}`}>
        <p className="text-xs text-slate-600">
          {facts.join(' · ')}
          {result.demo && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-800">demo data</span>}
        </p>
        <CopyButton result={result} />
      </div>
    </section>
  )
}

/** The one sentence that decides the verdict, set like a pull quote: the proof. */
function KeyEvidence({ result }: { result: CheckResult }) {
  if (result.verdict !== 'supported' && result.verdict !== 'contradicted') return null
  const want = result.verdict === 'supported' ? 'supports' : 'contradicts'
  const e = result.claims.flatMap((c) => c.evidence).find((x) => x.counted && x.stance === want)
  if (!e) return null
  const v = VERDICT[result.verdict]
  return (
    <figure className="relative border-b border-slate-200 pb-4 pt-1">
      <span aria-hidden="true" className={`absolute right-0 -top-2 select-none font-serif text-7xl leading-none ${v.accent} opacity-20`}>
        “
      </span>
      <p className={`relative mb-2 text-xs font-semibold uppercase tracking-[0.18em] ${v.accent}`}>
        {result.verdict === 'supported' ? 'The source confirms it' : 'What the source actually says'}
      </p>
      <blockquote className="relative font-serif text-lg leading-snug text-slate-900">{e.quote}</blockquote>
      <figcaption className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
        <span>—</span>
        <span className="font-semibold text-slate-800">{e.source.publisher}</span>
        <span>{e.source.published_at}</span>
        <SourceTrust e={e} />
        <a href={e.source.url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 font-medium text-indigo-600 transition-colors hover:text-indigo-500">
          Open source <UiIcon name="external" className="h-3 w-3" />
        </a>
      </figcaption>
    </figure>
  )
}

/** Is the publisher one that counts (public body / news outlet), or not? */
function SourceTrust({ e }: { e: Evidence }) {
  if (e.counted)
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200">
        <Icon className="h-3 w-3">
          <path d="M12 3 5 6v5c0 4.4 3 8.3 7 9.5 4-1.2 7-5.1 7-9.5V6l-7-3Z" />
          <path d="m9 12 2 2 4-4" />
        </Icon>
        Verified {e.source.kind}
      </span>
    )
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-800 ring-1 ring-orange-200">
      <Icon className="h-3 w-3">
        <path d="M12 8v5M12 16.5h.01" />
        <circle cx="12" cy="12" r="9" />
      </Icon>
      {e.source.kind === 'anonymous website' ? 'Anonymous website: not counted' : 'Not counted'}
    </span>
  )
}

function EvidenceItem({ e }: { e: Evidence }) {
  const supports = e.stance === 'supports'
  const rule = !e.counted ? 'border-dashed border-slate-300' : supports ? 'border-emerald-500' : 'border-red-500'
  const stance = !e.counted ? 'text-slate-500' : supports ? 'text-emerald-700' : 'text-red-700'
  return (
    <li className={`border-l-[3px] py-0.5 pl-4 ${rule}`}>
      <div className="mb-1.5 flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1 text-xs font-semibold ${stance}`}>
          <Icon className="h-3.5 w-3.5">{supports ? <path d="m6 12.5 4 4 8-9" /> : <path d="M7 7l10 10M17 7 7 17" />}</Icon>
          {supports ? 'Supports the claim' : 'Contradicts the claim'}
        </span>
        <SourceTrust e={e} />
      </div>
      <blockquote className={`text-sm italic ${e.counted ? 'text-slate-900' : 'text-slate-500'}`}>“{e.quote}”</blockquote>
      <p className="mt-2 text-xs text-slate-600">
        <span className="font-medium text-slate-800">{e.source.publisher}</span> · {e.source.published_at} ·{' '}
        <a href={e.source.url} target="_blank" rel="noreferrer" className="text-indigo-600 underline-offset-4 decoration-indigo-300 transition-colors duration-200 hover:text-indigo-500 hover:underline">
          {e.source.title}
        </a>{' '}
        <span className="text-slate-400">({e.sentence_id})</span>
      </p>
      {e.reason && (
        <p className="mt-1.5 text-xs text-slate-500">
          <span className="font-medium text-slate-600">Why: </span>
          {e.reason}
          {e.decided_by === 'ai' && <span className="ml-1 rounded bg-violet-100 px-1 py-0.5 text-[10px] font-semibold text-violet-700">AI</span>}
        </p>
      )}
    </li>
  )
}

function ClaimBlock({ c, n, total }: { c: Claim; n: number; total: number }) {
  return (
    <section className="space-y-3 border-t border-slate-200 pt-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold text-slate-900">
          {total > 1 && <span className="font-normal text-slate-500">Claim {n}: </span>}
          {c.claim}
        </p>
        <VerdictBadge verdict={c.verdict} />
      </div>
      {c.unclear && <p className="border-l-4 border-amber-400 bg-amber-50 px-3 py-2 text-xs text-amber-900">Unclear: {c.unclear}</p>}
      {c.evidence.length > 0 ? (
        <ul className="space-y-4">
          {c.evidence.map((e) => (
            <EvidenceItem key={e.sentence_id} e={e} />
          ))}
        </ul>
      ) : (
        <p className="text-xs text-slate-500">No sentence in the sources mentions this.</p>
      )}
    </section>
  )
}

export function ResultCard({ result }: { result: CheckResult }) {
  return (
    <div className="space-y-4 motion-safe:animate-fade-in-up">
      <VerdictBanner result={result} />
      <KeyEvidence result={result} />

      {result.review ? (
        <p className="border-l-4 border-indigo-400 bg-indigo-50 px-3 py-2 text-sm text-indigo-900">
          Reviewed by {result.review.reviewer_email}: <b>{reviewLabel(result.review.decision)}</b>
          {result.review.note && <> · “{result.review.note}”</>}
        </p>
      ) : (
        result.needs_review && (
          <p className="border-l-4 border-amber-400 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <b>A person will review this.</b> {result.review_reason}
          </p>
        )
      )}

      {result.image_url && <img src={result.image_url} alt="Checked image" className="max-h-64 rounded border border-slate-200" />}

      {result.image_findings.length > 0 && (
        <div className="border-l-4 border-orange-500 bg-orange-50 px-3 py-2.5">
          <p className="mb-1 text-sm font-semibold text-orange-900">Image findings</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-orange-900">
            {result.image_findings.map((f, i) => (
              <li key={i}>
                {f.detail}
                {f.overlay_url && (
                  <a href={f.overlay_url} target="_blank" rel="noreferrer" className="ml-1 text-indigo-600 underline-offset-4 decoration-indigo-300 transition-colors duration-200 hover:text-indigo-500 hover:underline">
                    Show differences
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.transcript && (
        <details className="text-sm">
          <summary className="cursor-pointer text-slate-600">Text read from the image</summary>
          <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-100 p-3 font-sans text-xs text-slate-700">{result.transcript}</pre>
        </details>
      )}

      {result.claims.length > 0 && (
        <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{result.claims.length > 1 ? 'Evidence for each claim' : 'All evidence'}</p>
      )}
      <div className="space-y-5">
        {result.claims.length === 0 ? (
          <p className="text-sm text-slate-600">No claim found to check.</p>
        ) : (
          result.claims.map((c, i) => <ClaimBlock key={i} c={c} n={i + 1} total={result.claims.length} />)
        )}
      </div>
    </div>
  )
}

export function reviewLabel(d: string) {
  return { confirm: 'Verdict confirmed', change_verdict: 'Verdict changed', send_to_reporter: 'Sent to a reporter' }[d] ?? d
}

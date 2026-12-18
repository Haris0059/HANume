import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import { USING_FAKE_API } from '../api'

type Variant = 'primary' | 'secondary' | 'ghost' | 'soft' | 'upgrade'
type Size = 'sm' | 'md' | 'lg'

// Apple-style press for everything clickable: shrinks fast when pressed (100 ms), springs back slower (200 ms).
// No lift on hover, only a colour change. Movement is skipped when the OS asks for reduced motion.
export const PRESS = 'transition duration-200 active:duration-100 motion-safe:active:scale-[0.97]'
/** The same press for controls that can be disabled: a disabled button does not move. */
export const PRESS_ENABLED = 'transition duration-200 active:duration-100 motion-safe:enabled:active:scale-[0.97]'
export const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2'

const BASE = `inline-flex select-none items-center justify-center gap-2 rounded-lg font-medium ${FOCUS} disabled:cursor-not-allowed aria-disabled:cursor-not-allowed`
const VARIANT: Record<Variant, string> = {
  primary:
    'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-500 hover:shadow-md hover:shadow-indigo-600/30 ' +
    'disabled:bg-indigo-300 disabled:shadow-none disabled:hover:bg-indigo-300',
  secondary:
    'border border-slate-300 bg-white text-slate-800 shadow-sm hover:border-slate-400 hover:bg-slate-50 hover:shadow ' +
    'disabled:text-slate-400 disabled:hover:bg-white',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  // Same solid accent as primary, with the sparkle icon to mark it; no gradients anywhere.
  upgrade: 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-500 hover:shadow-md hover:shadow-indigo-600/30',
  soft: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-100 hover:ring-indigo-300',
}
const SIZE: Record<Size, string> = { sm: 'px-2.5 py-1.5 text-xs', md: 'px-4 py-2 text-sm', lg: 'px-5 py-2.5 text-[15px]' }

export const buttonClass = (variant: Variant = 'primary', size: Size = 'md') => `${BASE} ${VARIANT[variant]} ${SIZE[size]}`

export function Button({ variant = 'primary', size = 'md', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button {...p} className={`${buttonClass(variant, size)} ${PRESS_ENABLED} ${className}`} />
}

/** A link that looks like a button (same motion). */
export function ButtonLink({ variant = 'primary', size = 'md', className = '', ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant; size?: Size }) {
  return <a {...p} className={`${buttonClass(variant, size)} ${PRESS} ${className}`} />
}

/** Square button with only an icon; `label` is the tooltip and the screen-reader name. */
export function IconButton({ label, children, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      {...p}
      title={label}
      aria-label={label}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 ${FOCUS} ${PRESS} ${className}`}
    >
      {children}
    </button>
  )
}

/** Small stroke icons used across the app. */
const ICONS = {
  history: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  logout: (
    <>
      <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
      <path d="M10 16l-4-4 4-4M6 12h10" />
    </>
  ),
  back: <path d="m14.5 6-6 6 6 6" />,
  up: <path d="M12 19V5M6 11l6-6 6 6" />,
  sparkle: <path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9L12 3.5ZM18.5 15.5l.8 2 2 .7-2 .8-.8 2-.7-2-2-.8 2-.7.7-2Z" />,
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 19.5c1.2-3.3 3.9-5 7-5s5.8 1.7 7 5" />
    </>
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
    </>
  ),
  check: <path d="m5.5 12.5 4 4 9-9" />,
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="m20.5 15.5-4.5-4.5-8.5 8.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </>
  ),
  external: (
    <>
      <path d="M14 5h5v5M19 5l-8 8" />
      <path d="M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4" />
    </>
  ),
}

export function Icon({ name, className = 'h-4 w-4' }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  )
}

/** Inline text link. */
export const linkClass =
  'font-medium text-indigo-600 underline-offset-4 decoration-indigo-300 transition-colors duration-200 hover:text-indigo-500 hover:underline ' +
  'focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  // A plain page section: no frame. Pages draw lines between sections where they need them.
  return <div className={className}>{children}</div>
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null
  return <p className="border-l-4 border-red-500 bg-red-50 px-3 py-2 text-sm text-red-700">{children}</p>
}

export function DemoBanner() {
  if (!USING_FAKE_API) return null
  return (
    <div className="bg-amber-100 px-3 py-1.5 text-center text-xs text-amber-900">
      Demo mode: answers come from the sample pack, not the real backend.
    </div>
  )
}

export function Spinner() {
  return <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
}

// ---------- Type scale (use these instead of picking sizes per page) ----------
// hero 3xl/bold · page title 2xl/semibold · section lg/semibold · body sm · meta xs · eyebrow xs/uppercase

export function HeroTitle({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <h1 className={`text-3xl font-bold tracking-tight text-slate-900 ${className}`}>{children}</h1>
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{children}</h1>
      {sub && <p className="mt-1 text-sm text-slate-600">{sub}</p>}
    </div>
  )
}

export function SectionTitle({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <h2 className={`text-lg font-semibold text-slate-900 ${className}`}>{children}</h2>
}

/** Small uppercase label above a section ("Details", "Our verdict"). Colour can be overridden. */
export const eyebrowClass = 'text-xs font-semibold uppercase tracking-wider'

/** Shield with a check mark + wordmark. */
export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const box = size === 'lg' ? 'h-9 w-9' : 'h-8 w-8'
  const text = size === 'lg' ? 'text-2xl' : 'text-xl'
  return (
    <span className="inline-flex items-center gap-2">
      <svg viewBox="0 0 32 32" className={box} aria-hidden="true">
        <path d="M16 2 4 6.5v8.2c0 7.4 5.1 13.4 12 15.3 6.9-1.9 12-7.9 12-15.3V6.5L16 2Z" fill="#4f46e5" />
        <path d="m10.5 16.2 3.8 3.8 7.4-7.6" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`${text} font-bold tracking-tight text-slate-900`}>
        Fact<span className="text-indigo-600">Check</span>
      </span>
    </span>
  )
}

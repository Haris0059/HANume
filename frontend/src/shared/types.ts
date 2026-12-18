// Shapes of the backend API (docs/architecture.md, section 6) + the pricing fields the frontend needs.

export type Role = 'user' | 'reviewer' | 'admin'
// 'school' is shown as Education (business plan, D45); the id stays 'school' to match the backend.
export type PlanId = 'free' | 'pro' | 'newsroom' | 'enterprise' | 'school'
export type LimitPeriod = 'day' | 'month'

/** Plan + checks used in the plan's period (Free: today, others: this month). Guests are always on Free. */
export interface Usage {
  plan: PlanId
  /** day or month: the window checks_used counts in. Missing → the plan's limit_period. */
  period?: LimitPeriod
  /** Checks used in the current period. */
  checks_used: number
  /** Limit per period; null = unlimited. */
  checks_limit: number | null
  /** Image checks used / allowed in the period (Free: 3 a day); null = no extra cap. */
  image_checks_used?: number
  image_checks_limit?: number | null
}

export interface User extends Usage {
  id: number
  email: string
  role: Role
}

export interface AuthResponse {
  token: string
  user: User
}

export type Verdict = 'supported' | 'contradicted' | 'mixed' | 'no_evidence'
export type Stance = 'supports' | 'contradicts'
export type PublisherKind = 'public body' | 'news outlet' | 'anonymous website'

export interface SourceRef {
  source_id: string
  title: string
  publisher: string
  kind: PublisherKind
  url: string
  published_at: string
}

export interface Evidence {
  sentence_id: string
  stance: Stance
  /** false = shown but not used for the verdict (e.g. anonymous website). */
  counted: boolean
  /** Always loaded from the database by sentence_id, never written by the AI. */
  quote: string
  /** Why this sentence supports or contradicts, in plain words. Missing in the fake API. */
  reason?: string
  /** rules = our own code decided; ai = the AI step (only for what the rules left open). */
  decided_by?: 'rules' | 'ai'
  source: SourceRef
}

export interface Claim {
  claim: string
  verdict: Verdict
  evidence: Evidence[]
  unclear: string | null
}

export interface ImageFinding {
  kind: 'pixel_diff' | 'text_diff'
  detail: string
  overlay_url: string | null
}

export interface Review {
  decision: ReviewDecision
  note: string
  reviewer_email: string
  created_at: string
}

export type ReviewDecision = 'confirm' | 'change_verdict' | 'send_to_reporter'

export interface CheckResult {
  id: number
  created_at: string
  input_text: string | null
  image_url: string | null
  verdict: Verdict
  needs_review: boolean
  review_reason: string | null
  transcript: string | null
  claims: Claim[]
  image_findings: ImageFinding[]
  review: Review | null
  /** Only set by the fake API, so the UI can label demo data. */
  demo?: boolean
}

export interface CheckInput {
  text?: string
  image?: File | Blob
  image_url?: string
  /** Where the user found it (extension: the page URL). */
  page_url?: string
}

export interface Plan {
  id: PlanId
  name: string
  price_eur: number
  billing_period: 'month' | 'year'
  checks_limit: number | null
  image_checks_limit: number | null
  limit_period: LimitPeriod
  /** null = every member */
  reviewer_seats: number | null
  has_review_queue: boolean
  for_who: string
  features: string[]
  /** The fields below are frontend-only (the backend list may not have them); plans.ts fills them in by id. */
  /** individual = Free/Pro (B2C), organisation = Newsroom/Enterprise/Education (B2B). */
  audience?: 'individual' | 'organisation'
  /** self = pick it here (card, monthly); invoice = set up by us, billed yearly. */
  checkout?: 'self' | 'invoice'
  /** "seat" when the price is per seat (Enterprise). */
  price_unit?: 'seat'
  /** Short line under the price, e.g. "Yearly contract, 11+ seats". */
  price_note?: string
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

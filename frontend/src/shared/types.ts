// Shapes of the backend API (docs/architecture.md, section 6) + the pricing fields the frontend needs.

export type Role = 'user' | 'reviewer'
export type PlanId = 'free' | 'pro' | 'newsroom'

/** Plan + checks used this month. For a guest (no login) the plan is always Free. */
export interface Usage {
  plan: PlanId
  /** Checks used in the current calendar month. */
  checks_used: number
  /** Monthly limit; null = unlimited. */
  checks_limit: number | null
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
  price_eur_month: number
  checks_limit: number | null
  for_who: string
  features: string[]
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

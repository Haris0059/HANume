// FAKE API: stands in for the backend until it is ready. Delete once VITE_API_URL points at the real one.
//
// It follows the same rules as the real pipeline (docs/architecture.md, section 4):
// - quotes are loaded from data/sample-pack/sources.json by sentence ID, never typed in here;
// - the verdict is computed by code from the stances;
// - anonymous websites are shown but not counted;
// - anything it doesn't recognise is "no_evidence" and goes to review. It does NOT guess.
// The stances per tip come from docs/test-plan.md ("Expected"), which the team still has to check.
// Results are marked `demo: true` so the UI labels them as demo data.

import sources from '../../../../data/sample-pack/sources.json'
import publishersCsv from '../../../../data/sample-pack/publishers.csv?raw'
import claimsCsv from '../../../../data/sample-pack/claims.csv?raw'
import { getGuestId, type Api } from './index'
import { PLANS, periodWord, planById } from '../plans'
import { getItem, setItem } from '../storage'
import {
  ApiError,
  type CheckInput,
  type CheckResult,
  type Claim,
  type Evidence,
  type ImageFinding,
  type PublisherKind,
  type Stance,
  type User,
  type Verdict,
} from '../types'

// ---------- sample pack ----------

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (cell += '"'), i++
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') row.push(cell), (cell = '')
    else if (c === '\n') row.push(cell), rows.push(row), (row = []), (cell = '')
    else if (c !== '\r') cell += c
  }
  if (cell || row.length) row.push(cell), rows.push(row)
  const [head, ...body] = rows
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])))
}

const publishers = new Map(parseCsv(publishersCsv).map((p) => [p.publisher_id, p]))
const tips = parseCsv(claimsCsv)

/** Loads a sentence by its ID ("S-02#1"). Unknown IDs return null and are dropped, as in the backend. */
function loadEvidence(sentenceId: string, stance: Stance): Evidence | null {
  const [sourceId, pos] = sentenceId.split('#')
  const src = sources.find((s) => s.source_id === sourceId)
  const quote = src?.text[Number(pos)]
  if (!src || quote === undefined) return null
  const pub = publishers.get(src.publisher_id)
  const kind = (pub?.kind ?? 'anonymous website') as PublisherKind
  return {
    sentence_id: sentenceId,
    stance,
    counted: kind !== 'anonymous website',
    quote,
    source: {
      source_id: src.source_id,
      title: src.title,
      publisher: pub?.name ?? src.publisher_id,
      kind,
      url: src.url,
      published_at: src.published_at,
    },
  }
}

// ---------- canned answers per tip (stances from docs/test-plan.md) ----------

interface Canned {
  transcript?: string
  claims: { claim: string; evidence: [string, Stance][]; unclear?: string; notCounted?: string[] }[]
  findings?: Omit<ImageFinding, 'overlay_url'>[]
}

// Transcripts were copied from the sample images by reading them; the real backend does this with Claude vision.
const CANNED: Record<string, Canned> = {
  'FC-301': { claims: [{ claim: 'From January a bus ticket in Varnholt costs EUR 2.08.', evidence: [['S-02#0', 'supports']] }] },
  'FC-302': {
    transcript:
      'transit.varnholt.example/news/fares-2027 · Varnholt Transit Authority · Press release · 25 Nov 2026\n' +
      'Single fares rise 40% from 1 January\n' +
      'From 1 January 2027, a single bus ticket will cost EUR 2.80 up from EUR 2.00.\n' +
      'This is a rise of 40 percent.\nMonthly passes stay at EUR 45.',
    claims: [{ claim: 'Bus fares are going up 40% in January', evidence: [['S-02#0', 'contradicts'], ['S-02#1', 'contradicts']] }],
    findings: [
      { kind: 'pixel_diff', detail: 'The screenshot differs from the published page (S-02.png) in 3 places: the headline, the ticket price and the percentage.' },
      { kind: 'text_diff', detail: 'Screenshot: "40%", "EUR 2.80", "40 percent". Published page: "4%", "EUR 2.08", "4 percent".' },
    ],
  },
  'FC-303': { claims: [{ claim: 'Unemployment in Varnholt went up to 6% this year.', evidence: [['S-03#0', 'supports'], ['S-03#1', 'supports']] }] },
  'FC-304': { claims: [{ claim: 'Fewer people have jobs in Varnholt than a year ago.', evidence: [['S-03#2', 'contradicts']] }] },
  'FC-305': {
    claims: [{ claim: 'The Water Board will cut water every night from January.', evidence: [['S-04#2', 'contradicts'], ['S-08#0', 'supports']] }],
  },
  'FC-307': {
    transcript:
      'Varnholt Water Board @varnholtwater · 9 Dec\nPlanned maintenance. Water supply in the Harbour district will be ' +
      'interrupted on 13 January 2027 from 09:00 to 15:00. No other districts are affected.\n' +
      'HARBOUR DISTRICT · 13 January 2027 · 09:00 to 15:00 · water.varnholt.example',
    claims: [
      { claim: 'Water supply in the Harbour district will be interrupted on 13 January 2027 from 09:00 to 15:00.', evidence: [['S-04#0', 'supports']] },
      { claim: 'No other districts are affected.', evidence: [['S-04#1', 'supports']] },
    ],
  },
  'FC-308': {
    claims: [
      {
        claim: 'The new bridge opens on 04/03.',
        evidence: [['S-05#0', 'supports']],
        notCounted: ['S-05#0'],
        unclear: 'Date format is ambiguous: "04/03" can be 4 March or 3 April. A person has to decide.',
      },
    ],
  },
  'FC-309': {
    claims: [
      { claim: 'The council voted for 12 electric buses.', evidence: [['S-01#1', 'supports']] },
      { claim: 'The council voted for free bus travel for students.', evidence: [['S-01#2', 'contradicts']] },
    ],
  },
  'FC-310': {
    transcript: '“We will not close a single library branch in 2027.”\nIlse Brandvold, Mayor of Varnholt',
    claims: [{ claim: 'Mayor Ilse Brandvold said: "We will not close a single library branch in 2027."', evidence: [['S-01#3', 'supports']] }],
  },
  'FC-311': {
    transcript: '“We will close three library branches in 2027.”\nIlse Brandvold, Mayor of Varnholt',
    claims: [
      { claim: 'Mayor Ilse Brandvold said: "We will close three library branches in 2027."', evidence: [['S-01#3', 'contradicts'], ['S-09#0', 'contradicts']] },
    ],
    findings: [
      { kind: 'text_diff', detail: 'Quote card: "We will close three library branches in 2027." Source S-01#3: "We will not close a single library branch in 2027."' },
    ],
  },
  'FC-312': { claims: [{ claim: 'The flu vaccine contains mercury.', evidence: [['S-06#1', 'contradicts']] }] },
  'FC-313': { claims: [{ claim: 'Flu jabs are free for over-65s this winter.', evidence: [['S-06#0', 'supports']] }] },
  'FC-314': { claims: [{ claim: 'Varnholt schools stay closed until February.', evidence: [['S-07#0', 'contradicts'], ['S-07#1', 'contradicts']] }] },
  'FC-315': { claims: [{ claim: 'The Eskmere bridge went EUR 3 million over budget.', evidence: [['S-05#2', 'supports']] }] },
  'FC-316': { claims: [{ claim: 'The Festival of Lights had more than 40,000 visitors this year.', evidence: [['S-10#0', 'supports']] }] },
  'FC-317': { claims: [{ claim: 'Old Market car park closes in January.', evidence: [['S-01#4', 'contradicts']] }] },
  'FC-318': { claims: [{ claim: 'The Northgate library will open on Sundays from February.', evidence: [['S-09#1', 'supports']] }] },
  // The original published screenshot: must give no image findings (test plan, extra test).
  'S-02': {
    claims: [{ claim: 'Single fares rise 4% from 1 January', evidence: [['S-02#0', 'supports'], ['S-02#1', 'supports']] }],
  },
}
CANNED['FC-306'] = CANNED['FC-305']
// The text of an image tip, sent without its image: same claims, but no transcript and no image findings.
CANNED['FC-302#text'] = { claims: CANNED['FC-302'].claims }
CANNED['FC-311#text'] = {
  claims: [{ claim: 'Mayor admits libraries will close', evidence: [['S-01#3', 'contradicts'], ['S-09#0', 'contradicts']] }],
}

// ---------- verdict rules (same as the backend's plain-code step) ----------

function claimVerdict(ev: Evidence[]): Verdict {
  const counted = ev.filter((e) => e.counted)
  if (counted.length === 0) return 'no_evidence'
  const s = new Set(counted.map((e) => e.stance))
  return s.size > 1 ? 'mixed' : s.has('supports') ? 'supported' : 'contradicted'
}

function overallVerdict(claims: Claim[]): Verdict {
  if (claims.length === 0) return 'no_evidence'
  const v = new Set(claims.map((c) => c.verdict))
  return v.size === 1 ? claims[0].verdict : 'mixed'
}

function buildResult(key: string | null, base: Pick<CheckResult, 'id' | 'created_at' | 'input_text' | 'image_url'>): CheckResult {
  const canned = key ? CANNED[key] : undefined
  const claims: Claim[] = (canned?.claims ?? []).map((c) => {
    const evidence = c.evidence
      .map(([id, stance]) => loadEvidence(id, stance))
      .filter((e): e is Evidence => e !== null)
      .map((e) => (c.notCounted?.includes(e.sentence_id) ? { ...e, counted: false } : e))
    return { claim: c.claim, evidence, verdict: claimVerdict(evidence), unclear: c.unclear ?? null }
  })
  if (!canned && base.input_text) claims.push({ claim: base.input_text, evidence: [], verdict: 'no_evidence', unclear: null })

  const findings: ImageFinding[] = (canned?.findings ?? []).map((f) => ({ ...f, overlay_url: null }))
  const verdict = overallVerdict(claims)
  const reasons: string[] = []
  if (!canned && base.image_url && !base.input_text) reasons.push('Demo mode can only read the sample-pack images; the backend will read any image')
  if (claims.length === 0 || claims.some((c) => c.evidence.length === 0)) reasons.push('No source sentence found')
  if (verdict === 'mixed') reasons.push('Claims have different outcomes')
  claims.forEach((c) => c.unclear && reasons.push(c.unclear))
  if (findings.length) reasons.push('Image differs from the published source')

  return {
    ...base,
    verdict,
    needs_review: reasons.length > 0,
    review_reason: reasons.join('. ') || null,
    transcript: canned?.transcript ?? null,
    claims,
    image_findings: findings,
    review: null,
    demo: true,
  }
}

const words = (s: string) => new Set(s.toLowerCase().replace(/[^a-z0-9% ]+/g, ' ').split(/\s+/).filter(Boolean))

/** Finds which sample tip the input is. Image name first (FC-302.png), then the typed text. */
function matchTip(text: string, imageName: string): string | null {
  const byImage = imageName.match(/(FC-3\d\d|S-02)/i)?.[1].toUpperCase()
  if (byImage && CANNED[byImage]) return byImage
  if (!text.trim()) return null
  const a = words(text)
  let best: { id: string; score: number } | null = null
  for (const t of tips) {
    if (!t.claim_text) continue
    // An image tip's text alone only counts when we have a text-only answer for it (FC-310's text is just a question).
    if (t.attachment && !CANNED[`${t.claim_id}#text`]) continue
    const b = words(t.claim_text)
    const inter = [...a].filter((w) => b.has(w)).length
    const score = inter / new Set([...a, ...b]).size
    if (!best || score > best.score) best = { id: t.attachment ? `${t.claim_id}#text` : t.claim_id, score }
  }
  return best && best.score >= 0.6 ? best.id : null
}

// ---------- fake accounts + storage ----------

interface Db {
  users: (User & { password_hash: string; month: string; image_checks_used?: number })[]
  tokens: Record<string, number>
  /** user_id 0 = made by a guest (no account). */
  checks: (CheckResult & { user_id: number; guest_id?: string })[]
  /** Free-plan usage of guests, by guest ID. */
  guests?: Record<string, { month: string; checks_used: number; image_checks_used?: number }>
}

const DB_KEY = 'fc_fake_db'
const thisMonth = () => new Date().toISOString().slice(0, 7)
/** Key of the plan's current period: the day for Free (10 a day), the month otherwise. */
const periodKey = (plan: string) => (planById(plan).limit_period === 'day' ? new Date().toISOString().slice(0, 10) : thisMonth())

async function hash(pw: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pw))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function loadDb(): Promise<Db> {
  const db = await getItem<Db>(DB_KEY)
  if (db) return db
  // Demo reviewer so the review queue can be shown without registering.
  return {
    users: [
      {
        id: 1,
        email: 'editor@courier.example',
        password_hash: await hash('factcheck'),
        role: 'reviewer',
        plan: 'newsroom',
        checks_used: 0,
        checks_limit: null,
        month: thisMonth(),
      },
    ],
    tokens: {},
    checks: [],
  }
}
const saveDb = (db: Db) => setItem(DB_KEY, db)
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

function publicUser(u: Db['users'][number]): User {
  const { password_hash: _p, month: _m, ...rest } = u
  const plan = planById(u.plan)
  return { ...rest, period: plan.limit_period, image_checks_used: u.image_checks_used ?? 0, image_checks_limit: plan.image_checks_limit }
}

async function auth(db: Db, token: string) {
  const id = db.tokens[token]
  const u = db.users.find((x) => x.id === id)
  if (!u) throw new ApiError(401, 'Please log in again')
  if (u.month !== periodKey(u.plan)) (u.month = periodKey(u.plan)), (u.checks_used = 0), (u.image_checks_used = 0)
  return u
}

/** Guests are on the Free plan; their checks are counted per guest ID. */
async function guestUsage(db: Db) {
  const id = await getGuestId()
  db.guests ??= {}
  const g = (db.guests[id] ??= { month: periodKey('free'), checks_used: 0 })
  if (g.month !== periodKey('free')) (g.month = periodKey('free')), (g.checks_used = 0), (g.image_checks_used = 0)
  return { id, g }
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((ok, fail) => {
    const r = new FileReader()
    r.onload = () => ok(r.result as string)
    r.onerror = () => fail(r.error)
    r.readAsDataURL(blob)
  })
}

function newToken(db: Db, userId: number) {
  const token = crypto.randomUUID()
  db.tokens[token] = userId
  return token
}

export const fakeApi: Api = {
  async register(email, password) {
    const db = await loadDb()
    email = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new ApiError(422, 'Enter a valid email address')
    if (password.length < 8) throw new ApiError(422, 'Password must be at least 8 characters')
    if (db.users.some((u) => u.email === email)) throw new ApiError(409, 'An account with this email already exists')
    const free = planById('free')
    const u = {
      id: Math.max(0, ...db.users.map((x) => x.id)) + 1,
      email,
      password_hash: await hash(password),
      role: 'user' as const,
      plan: free.id,
      checks_used: 0,
      checks_limit: free.checks_limit,
      month: periodKey('free'),
    }
    db.users.push(u)
    const token = newToken(db, u.id)
    await saveDb(db)
    return { token, user: publicUser(u) }
  },

  async login(email, password) {
    const db = await loadDb()
    const u = db.users.find((x) => x.email === email.trim().toLowerCase())
    if (!u || u.password_hash !== (await hash(password))) throw new ApiError(401, 'Wrong email or password')
    const token = newToken(db, u.id)
    await saveDb(db)
    return { token, user: publicUser(u) }
  },

  async me(token) {
    const db = await loadDb()
    const u = await auth(db, token)
    await saveDb(db)
    return publicUser(u)
  },

  async usage(token) {
    const db = await loadDb()
    if (token) {
      const u = await auth(db, token)
      await saveDb(db)
      const p = planById(u.plan)
      return { plan: u.plan, period: p.limit_period, checks_used: u.checks_used, checks_limit: u.checks_limit, image_checks_used: u.image_checks_used ?? 0, image_checks_limit: p.image_checks_limit }
    }
    const { g } = await guestUsage(db)
    await saveDb(db)
    const free = planById('free')
    return { plan: 'free', period: free.limit_period, checks_used: g.checks_used, checks_limit: free.checks_limit, image_checks_used: g.image_checks_used ?? 0, image_checks_limit: free.image_checks_limit }
  },

  async createCheck(token, input: CheckInput) {
    const db = await loadDb()
    const u = token ? await auth(db, token) : null
    const guest = u ? null : await guestUsage(db)
    const text = input.text?.trim() ?? ''
    if (!text && !input.image && !input.image_url) throw new ApiError(422, 'Add text or an image to check')
    const used = u ? u.checks_used : guest!.g.checks_used
    const limit = u ? u.checks_limit : planById('free').checks_limit
    if (limit !== null && used >= limit)
      throw new ApiError(
        402,
        u
          ? `You have used all ${limit} checks of the ${planById(u.plan).name} plan ${periodWord(planById(u.plan).limit_period)}`
          : `You have used all ${limit} free checks today. Create an account and pick a plan for more`,
      )
    // Free: only some of the daily checks may have images (business plan: 3 of 10).
    const hasImage = !!(input.image || input.image_url)
    const imgLimit = planById(u ? u.plan : 'free').image_checks_limit
    const imgUsed = (u ? u.image_checks_used : guest!.g.image_checks_used) ?? 0
    if (hasImage && imgLimit !== null && imgUsed >= imgLimit)
      throw new ApiError(402, `You have used your ${imgLimit} image checks for today. Text checks still work, or upgrade to Pro for more`)

    await wait(700) // feels like a real request
    const imageName = input.image instanceof File ? input.image.name : (input.image_url ?? '')
    const image_url = input.image ? await toDataUrl(input.image) : (input.image_url ?? null)
    const id = Math.max(0, ...db.checks.map((c) => c.id)) + 1
    const result = buildResult(matchTip(text, imageName), {
      id,
      created_at: new Date().toISOString(),
      input_text: text || null,
      image_url,
    })
    if (u) (u.checks_used++, hasImage && (u.image_checks_used = (u.image_checks_used ?? 0) + 1))
    else (guest!.g.checks_used++, hasImage && (guest!.g.image_checks_used = (guest!.g.image_checks_used ?? 0) + 1))
    db.checks.push({ ...result, user_id: u?.id ?? 0, guest_id: guest?.id })
    await saveDb(db)
    return result
  },

  async listChecks(token, opts) {
    const db = await loadDb()
    const u = await auth(db, token)
    let list = opts?.needs_review
      ? u.role === 'reviewer'
        ? db.checks.filter((c) => c.needs_review && !c.review)
        : []
      : db.checks.filter((c) => c.user_id === u.id)
    list = [...list].sort((a, b) => b.id - a.id)
    return list.map(({ user_id: _u, guest_id: _g, ...c }) => c)
  },

  async getCheck(token, id) {
    const db = await loadDb()
    const u = await auth(db, token)
    const c = db.checks.find((x) => x.id === id && (x.user_id === u.id || u.role === 'reviewer'))
    if (!c) throw new ApiError(404, 'Check not found')
    const { user_id: _u, guest_id: _g, ...rest } = c
    return rest
  },

  async review(token, id, decision, note) {
    const db = await loadDb()
    const u = await auth(db, token)
    if (u.role !== 'reviewer') throw new ApiError(403, 'Only reviewers can review checks')
    const c = db.checks.find((x) => x.id === id)
    if (!c) throw new ApiError(404, 'Check not found')
    c.review = { decision, note, reviewer_email: u.email, created_at: new Date().toISOString() }
    await saveDb(db)
    const { user_id: _u, guest_id: _g, ...rest } = c
    return rest
  },

  async plans() {
    return PLANS
  },

  // No payment in the demo: the plan just switches. Real billing is the backend's job.
  async choosePlan(token, planId) {
    const db = await loadDb()
    const u = await auth(db, token)
    const p = planById(planId)
    if (p.checkout === 'invoice') throw new ApiError(400, `${p.name} is set up by our team and billed yearly by invoice`)
    u.plan = p.id
    u.checks_limit = p.checks_limit
    u.role = p.has_review_queue ? 'reviewer' : 'user'
    await saveDb(db)
    return publicUser(u)
  },
}

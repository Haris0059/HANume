import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent } from 'react'
import { api } from '../api'
import { emitChecksChanged } from '../events'
import { useAuth } from '../auth'
import { ApiError, type CheckInput, type CheckResult } from '../types'
import { Button, ErrorText, Icon, Spinner } from './ui'

export interface Prefill {
  text?: string
  image_url?: string
  page_url?: string
  /** Changes every time something new is sent (right-click menu, example), so the form reacts. */
  nonce?: number
}

/** One result, and which part of the input it is about ("Your text", "Image 2 · card.png"); null when there was only one. */
export interface Checked {
  label: string | null
  result: CheckResult
}

/** How many images one submit may hold. Each image is its own check. */
export const MAX_IMAGES = 5

interface Attached {
  id: string
  file?: File
  url?: string
  /** Object URL (file) or the page URL (right-click menu), for the thumbnail. */
  preview: string
  name: string
}

let seq = 0
const fromFile = (file: File): Attached => ({ id: `f${++seq}`, file, preview: URL.createObjectURL(file), name: file.name || 'Pasted image' })
const fromUrl = (url: string): Attached => ({ id: `u${++seq}`, url, preview: url, name: url.split('/').pop()?.split('?')[0] || 'Image from the page' })
const release = (a: Attached) => a.file && URL.revokeObjectURL(a.preview)

export function CheckForm({
  onResults,
  onUpgrade,
  prefill,
  autoSubmit = false,
  large = false,
}: {
  onResults: (r: Checked[]) => void
  onUpgrade?: () => void
  prefill?: Prefill
  /** Run the check straight away when a prefill arrives (right-click menu). */
  autoSubmit?: boolean
  /** Bigger text box and controls (web app). */
  large?: boolean
}) {
  const { token, refresh } = useAuth()
  const [text, setText] = useState('')
  const [images, setImages] = useState<Attached[]>([])
  const [note, setNote] = useState('')
  const [error, setError] = useState<{ msg: string; limit: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  // Free the thumbnails' object URLs when the form goes away.
  const imagesRef = useRef(images)
  imagesRef.current = images
  useEffect(() => () => imagesRef.current.forEach(release), [])

  /**
   * The text and every image are separate checks, so nothing is silently ignored.
   * They run one after another; if the plan runs out halfway, the results so far are still shown.
   */
  async function run(text: string, imgs: Attached[], page_url?: string) {
    const jobs: { label: string | null; input: CheckInput }[] = []
    if (text.trim()) jobs.push({ label: 'Your text', input: { text, page_url } })
    imgs.forEach((a, i) =>
      jobs.push({
        label: imgs.length > 1 ? `Image ${i + 1} · ${a.name}` : 'Your image',
        input: { image: a.file, image_url: a.file ? undefined : a.url, page_url },
      }),
    )
    if (!jobs.length) return
    if (jobs.length === 1) jobs[0].label = null

    setBusy(true)
    setError(null)
    const done: Checked[] = []
    try {
      for (const j of jobs) done.push({ label: j.label, result: await api.createCheck(token, j.input) })
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      setError({
        msg: done.length ? `${done.length} of ${jobs.length} checked. The rest stopped: ${msg}` : msg,
        limit: e instanceof ApiError && e.status === 402,
      })
    } finally {
      if (done.length) {
        onResults(done)
        emitChecksChanged()
      }
      setBusy(false)
      void refresh()
    }
  }

  // Text or image sent from outside (right-click menu, example). The ref stops a second run for the same send.
  const handled = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (!prefill?.nonce || handled.current === prefill.nonce) return
    handled.current = prefill.nonce
    const imgs = prefill.image_url ? [fromUrl(prefill.image_url)] : []
    images.forEach(release)
    setText(prefill.text ?? '')
    setImages(imgs)
    setError(null)
    setNote('')
    if (autoSubmit) void run(prefill.text ?? '', imgs, prefill.page_url)
  }, [prefill?.nonce])

  function addFiles(list: FileList | File[] | null | undefined) {
    const files = [...(list ?? [])].filter((f) => f.type.startsWith('image/'))
    if (!files.length) return
    const room = MAX_IMAGES - images.length
    const take = files.slice(0, Math.max(0, room))
    setNote(files.length > take.length ? `Up to ${MAX_IMAGES} images at a time. ${files.length - take.length} not added.` : '')
    if (take.length) setImages((cur) => [...cur, ...take.map(fromFile)])
  }
  function removeImage(id: string) {
    setImages((cur) => {
      const gone = cur.find((a) => a.id === id)
      if (gone) release(gone)
      return cur.filter((a) => a.id !== id)
    })
    setNote('')
    if (fileInput.current) fileInput.current.value = ''
  }
  const onPaste = (e: ClipboardEvent) => {
    const files = [...e.clipboardData.files].filter((x) => x.type.startsWith('image/'))
    if (files.length) (e.preventDefault(), addFiles(files))
  }
  // Drag state: a counter, because dragenter/leave also fire for every child element.
  const drag = useRef(0)
  const [dragging, setDragging] = useState(false)
  const onDragEnter = (e: DragEvent) => {
    if (![...e.dataTransfer.types].includes('Files')) return
    drag.current++
    setDragging(true)
  }
  const onDragLeave = () => {
    drag.current = Math.max(0, drag.current - 1)
    if (drag.current === 0) setDragging(false)
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    drag.current = 0
    setDragging(false)
    addFiles(e.dataTransfer.files)
  }

  const hasText = !!text.trim()
  const count = (hasText ? 1 : 0) + images.length
  const full = images.length >= MAX_IMAGES

  function submit(e?: FormEvent) {
    e?.preventDefault()
    if (busy || count === 0) return
    void run(text, images, prefill?.page_url)
  }

  const isMac = typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform)
  const thumb = large ? 'h-20 w-20' : 'h-16 w-16'
  const label =
    count <= 1 ? 'Check it' : hasText ? `Check text and ${images.length} image${images.length === 1 ? '' : 's'}` : `Check ${images.length} images`

  return (
    <form onSubmit={submit} onPaste={onPaste} className={large ? 'space-y-4' : 'space-y-3'}>
      <div>
        <label htmlFor="fc-claim" className={`block font-serif text-slate-900 ${large ? 'text-xl' : 'text-lg'}`}>
          What did you read?
        </label>
        <p className="mt-0.5 text-sm text-slate-500">A claim, a quote, a forwarded message, or screenshots of it.</p>
      </div>

      {/* Composer: text box, attached images and tools in one frame */}
      <div
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
        className="relative rounded-lg border border-slate-300 bg-white transition-all duration-200 hover:border-slate-400 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100"
      >
        <textarea
          id="fc-claim"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit()
          }}
          rows={large ? 5 : 4}
          placeholder="e.g. “Bus fares are going up 40% in January!!”"
          className={`block w-full resize-none rounded-t-lg border-0 bg-transparent placeholder:text-slate-400 focus:outline-none focus:ring-0 ${
            large ? 'px-4 pb-2 pt-3.5 text-base' : 'px-3.5 pb-2 pt-3 text-sm'
          }`}
        />

        {images.length > 0 && (
          <ul className="flex flex-wrap gap-2 px-3 pb-3" aria-label="Images to check">
            {images.map((a, i) => (
              <li key={a.id} className="group relative motion-safe:animate-fade-in-up" title={a.name}>
                <img src={a.preview} alt={`Image ${i + 1}: ${a.name}`} className={`${thumb} rounded-md border border-slate-200 object-cover`} />
                {images.length > 1 && (
                  <span className="absolute bottom-1 left-1 rounded bg-slate-900/75 px-1 text-[0.65rem] font-semibold text-white">{i + 1}</span>
                )}
                <button
                  type="button"
                  onClick={() => removeImage(a.id)}
                  aria-label={`Remove ${a.name}`}
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-[0.65rem] text-white shadow transition-all duration-200 hover:bg-red-600 motion-safe:hover:scale-110"
                >
                  ✕
                </button>
              </li>
            ))}
            {!full && (
              <li>
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  aria-label="Add another image"
                  className={`${thumb} flex items-center justify-center rounded-md border border-dashed border-slate-300 text-2xl text-slate-400 transition-all duration-200 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-600`}
                >
                  +
                </button>
              </li>
            )}
          </ul>
        )}

        <div className="flex items-center gap-2 border-t border-slate-100 px-2 py-1.5">
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={full}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-slate-600 transition-all duration-200 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent motion-safe:enabled:active:scale-95"
          >
            <Icon name="image" className="h-4 w-4" />
            {images.length ? `Images ${images.length}/${MAX_IMAGES}` : 'Add images'}
          </button>
          <span className="hidden text-xs text-slate-400 sm:inline">or paste / drop them</span>
          <span className="ml-auto flex items-center gap-2 text-xs tabular-nums text-slate-400">
            {text.length > 0 && <span>{text.length}</span>}
            <kbd className="hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-sans text-[0.7rem] text-slate-500 sm:inline">
              {isMac ? '⌘' : 'Ctrl'} ↵
            </kbd>
          </span>
        </div>

        {dragging && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50/95 text-indigo-700">
            <Icon name="image" className="h-8 w-8" />
            <p className="font-medium">{full ? `You already have ${MAX_IMAGES} images` : 'Drop screenshots to check them'}</p>
          </div>
        )}
      </div>
      <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles(e.target.files)} />

      {note && <p className="text-xs text-amber-800">{note}</p>}
      {count > 1 && (
        <p className="border-l-2 border-indigo-300 pl-3 text-xs text-slate-600">
          {hasText ? 'The text and each image are' : 'Each image is'} checked <b>separately</b>, so you get one result each. This uses {count} checks.
        </p>
      )}
      {error && (
        <ErrorText>
          {error.msg}
          {error.limit && onUpgrade && (
            <button type="button" onClick={onUpgrade} className="ml-1 font-semibold underline">
              See plans
            </button>
          )}
        </ErrorText>
      )}
      <Button type="submit" size={large ? 'lg' : 'md'} disabled={busy || count === 0} className="relative w-full overflow-hidden">
        {busy ? (
          <>
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent motion-safe:animate-shimmer" />
            <Spinner /> <BusyText />
          </>
        ) : (
          <>
            <Icon name="search" className="h-4 w-4" />
            {label}
          </>
        )}
      </Button>
    </form>
  )
}

/** What is happening while we wait, in plain words. Changes every 1.2 s. */
function BusyText() {
  const steps = ['Reading what you sent…', 'Looking through published sources…', 'Comparing it sentence by sentence…']
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, steps.length - 1)), 1200)
    return () => clearInterval(t)
  }, [])
  return (
    <span key={i} className="motion-safe:animate-fade-in-up">
      {steps[i]}
    </span>
  )
}

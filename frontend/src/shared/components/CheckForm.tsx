import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent } from 'react'
import { api } from '../api'
import { emitChecksChanged } from '../events'
import { useAuth } from '../auth'
import { ApiError, type CheckInput, type CheckResult } from '../types'
import { Button, ErrorText, Spinner } from './ui'

export interface Prefill {
  text?: string
  image_url?: string
  page_url?: string
  /** Changes every time something new is sent (right-click menu, example), so the form reacts. */
  nonce?: number
}

/** One result, and which part of the input it is about (only set when text and image were checked separately). */
export interface Checked {
  part: 'text' | 'image' | null
  result: CheckResult
}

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
  const [file, setFile] = useState<File | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState<{ msg: string; limit: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!file) return
    const u = URL.createObjectURL(file)
    setPreview(u)
    return () => URL.revokeObjectURL(u)
  }, [file])

  /** Text and image together are checked as two separate checks, so neither is silently ignored. */
  async function run(text: string, image: { file?: File; url?: string }, page_url?: string) {
    const hasText = !!text.trim()
    const hasImage = !!(image.file || image.url)
    const jobs: { part: Checked['part']; input: CheckInput }[] = []
    const imageInput: CheckInput = { image: image.file, image_url: image.file ? undefined : image.url, page_url }
    if (hasText && hasImage) jobs.push({ part: 'text', input: { text, page_url } }, { part: 'image', input: imageInput })
    else if (hasImage) jobs.push({ part: null, input: imageInput })
    else if (hasText) jobs.push({ part: null, input: { text, page_url } })
    if (!jobs.length) return

    setBusy(true)
    setError(null)
    const done: Checked[] = []
    try {
      for (const j of jobs) done.push({ part: j.part, result: await api.createCheck(token, j.input) })
    } catch (e) {
      setError({ msg: e instanceof Error ? e.message : String(e), limit: e instanceof ApiError && e.status === 402 })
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
    setText(prefill.text ?? '')
    setFile(null)
    setImageUrl(prefill.image_url ?? null)
    setPreview(prefill.image_url ?? null)
    setError(null)
    if (autoSubmit) void run(prefill.text ?? '', { url: prefill.image_url }, prefill.page_url)
  }, [prefill?.nonce])

  function pickImage(f: File | undefined | null) {
    if (!f || !f.type.startsWith('image/')) return
    setFile(f)
    setImageUrl(null)
  }
  function clearImage() {
    setFile(null)
    setImageUrl(null)
    setPreview(null)
    if (fileInput.current) fileInput.current.value = ''
  }
  const onPaste = (e: ClipboardEvent) => {
    const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/'))
    if (f) (e.preventDefault(), pickImage(f))
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    pickImage(e.dataTransfer.files[0])
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    void run(text, { file: file ?? undefined, url: imageUrl ?? undefined }, prefill?.page_url)
  }

  const hasText = !!text.trim()
  const hasImage = !!(file || imageUrl)
  const both = hasText && hasImage
  return (
    <form onSubmit={submit} onPaste={onPaste} onDrop={onDrop} onDragOver={(e) => e.preventDefault()} className={large ? 'space-y-4' : 'space-y-3'}>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={large ? 6 : 4}
        placeholder="Paste a claim, quote or message… (you can also paste or drop a screenshot here)"
        className={`w-full resize-y rounded-lg border border-slate-300 transition-shadow duration-200 hover:border-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100 ${
          large ? 'px-4 py-3 text-base' : 'px-3 py-2 text-sm'
        }`}
      />
      {preview ? (
        <div className="relative inline-block">
          <img src={preview} alt="Image to check" className={`${large ? 'max-h-56' : 'max-h-40'} rounded-lg border border-slate-200 motion-safe:animate-fade-in-up`} />
          <button
            type="button"
            onClick={clearImage}
            className="absolute -right-2 -top-2 rounded-full bg-slate-800 px-1.5 text-xs text-white shadow transition-all duration-200 hover:bg-red-600 motion-safe:hover:scale-110"
            aria-label="Remove image"
          >
            ✕
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className={`w-full rounded-lg border-2 border-dashed border-slate-300 text-slate-500 transition-all duration-200 hover:border-indigo-400 hover:bg-indigo-50/60 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            large ? 'px-4 py-5 text-base' : 'px-3 py-3 text-sm'
          }`}
        >
          Add a screenshot or image (click, drop or paste)
        </button>
      )}
      <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => pickImage(e.target.files?.[0])} />
      {both && (
        <p className="rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-900 ring-1 ring-inset ring-indigo-200">
          The text and the image are checked <b>separately</b>, so you get a result for each. This uses 2 checks.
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
      <Button type="submit" size={large ? 'lg' : 'md'} disabled={busy || (!hasText && !hasImage)} className="w-full">
        {busy ? (
          <>
            <Spinner /> Checking against sources…
          </>
        ) : both ? (
          'Check text and image'
        ) : (
          'Check'
        )}
      </Button>
    </form>
  )
}

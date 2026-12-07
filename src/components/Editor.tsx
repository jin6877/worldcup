import { useEffect, useRef, useState } from 'react'
import { createTournament, getTournament, mediaUrl, updateTournament, uploadImage } from '../api'
import { linkProps, nameFromFile, navigate, resizeImage, useAuth } from '../lib'
import { LIMITS, type Item, type TournamentData } from '../types'
import { LoginGate } from './Header'
import { Button, Loading, Notice } from './ui'

type Draft = {
  key: string
  id?: number
  name: string
  image: string | null
  preview?: string
  status: 'idle' | 'uploading' | 'error'
  error?: string
}

let keySeq = 0
const newKey = () => `k${++keySeq}`
const MAX_FILE = 10 * 1024 * 1024
const MAX_DOC_BYTES = 64 * 1024

export function EditorPage({ sn }: { sn?: number }) {
  const auth = useAuth()
  if (auth.status === 'loading')
    return (
      <main className="mx-auto max-w-4xl px-4 sm:px-6">
        <Loading />
      </main>
    )
  if (auth.status === 'out') return <LoginGate next={sn ? { view: 'edit', t: sn } : { view: 'new' }} />
  return <Editor sn={sn} />
}

function Editor({ sn }: { sn?: number }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [loading, setLoading] = useState(!!sn)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const maxId = useRef(0)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.title = sn ? '월드컵 수정 — BRAG' : '월드컵 만들기 — BRAG'
    if (!sn) return
    let alive = true
    getTournament(sn)
      .then((d) => {
        if (!alive) return
        if (!d.mine) {
          setLoadError('내가 만든 월드컵만 수정할 수 있어요.')
          return
        }
        setTitle(d.data.title)
        setDescription(d.data.description ?? '')
        maxId.current = Math.max(0, ...d.data.items.map((i) => i.id))
        setDrafts(d.data.items.map((i) => ({ key: newKey(), id: i.id, name: i.name, image: i.image, status: 'idle' })))
      })
      .catch((e: Error) => alive && setLoadError(e.message))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [sn])

  const patch = (key: string, p: Partial<Draft>) => setDrafts((ds) => ds.map((d) => (d.key === key ? { ...d, ...p } : d)))

  async function uploadOne(key: string, file: File) {
    try {
      const blob = await resizeImage(file)
      if (blob.size > MAX_FILE) throw new Error('10MB 를 넘는 이미지예요.')
      const url = await uploadImage(blob, 'image.jpg')
      patch(key, { image: url, status: 'idle', error: undefined })
    } catch (e) {
      patch(key, { status: 'error', error: (e as Error).message || '업로드하지 못했어요.' })
    } finally {
      setProgress((p) => ({ ...p, done: p.done + 1 }))
    }
  }

  async function runQueue(jobs: { key: string; file: File }[]) {
    setProgress((p) => (p.done >= p.total ? { done: 0, total: jobs.length } : { ...p, total: p.total + jobs.length }))
    const queue = [...jobs]
    const worker = async () => {
      while (queue.length) {
        const j = queue.shift()!
        await uploadOne(j.key, j.file)
      }
    }
    await Promise.all([worker(), worker(), worker()])
  }

  function addFiles(list: FileList | null) {
    if (!list) return
    setError(null)
    const files = [...list].filter((f) => f.type.startsWith('image/'))
    const room = LIMITS.maxItems - drafts.length
    if (files.length > room) setError(`항목은 최대 ${LIMITS.maxItems}개라 ${files.length - room}장은 빼고 올렸어요.`)
    const take = files.slice(0, Math.max(0, room))
    const jobs = take.map((file) => ({ key: newKey(), file }))
    setDrafts((ds) => [
      ...ds,
      ...jobs.map(({ key, file }) => ({
        key,
        name: nameFromFile(file.name, LIMITS.itemName),
        image: null,
        preview: URL.createObjectURL(file),
        status: 'uploading' as const,
      })),
    ])
    if (jobs.length) void runQueue(jobs)
  }

  function replaceImage(key: string, file: File | undefined) {
    if (!file || !file.type.startsWith('image/')) return
    patch(key, { preview: URL.createObjectURL(file), status: 'uploading', error: undefined })
    void runQueue([{ key, file }])
  }

  const uploading = drafts.some((d) => d.status === 'uploading')

  function validate(): TournamentData | string {
    const t = title.trim()
    if (!t) return '제목을 입력해 주세요.'
    if (t.length > LIMITS.title) return `제목은 ${LIMITS.title}자까지 쓸 수 있어요.`
    const desc = description.trim()
    if (desc.length > LIMITS.description) return `설명은 ${LIMITS.description}자까지 쓸 수 있어요.`
    if (drafts.length < LIMITS.minItems) return `항목이 ${LIMITS.minItems}개 이상 있어야 대결을 할 수 있어요.`
    if (drafts.length > LIMITS.maxItems) return `항목은 ${LIMITS.maxItems}개까지예요.`
    if (uploading) return '이미지를 올리는 중이에요. 끝난 뒤에 저장해 주세요.'
    const blank = drafts.findIndex((d) => !d.name.trim())
    if (blank >= 0) return `${blank + 1}번째 항목의 이름을 입력해 주세요.`
    const long = drafts.findIndex((d) => d.name.trim().length > LIMITS.itemName)
    if (long >= 0) return `${long + 1}번째 항목 이름이 ${LIMITS.itemName}자를 넘어요.`
    // 기존 항목 id 는 유지, 새 항목은 지금까지의 최대 id + 1 부터 (통계 키가 id 기준)
    let next = maxId.current
    const items: Item[] = drafts.map((d) => ({
      id: d.id ?? ++next,
      name: d.name.trim(),
      image: d.image,
    }))
    const data: TournamentData = { title: t, items }
    if (desc) data.description = desc
    if (new TextEncoder().encode(JSON.stringify(data)).length > MAX_DOC_BYTES) return '데이터가 너무 커요. 항목 이름이나 설명을 줄여 주세요.'
    return data
  }

  async function save() {
    const v = validate()
    if (typeof v === 'string') {
      setError(v)
      return
    }
    setSaving(true)
    setError(null)
    try {
      const doc = sn ? await updateTournament(sn, v) : await createTournament(v)
      navigate({ view: 'detail', t: doc.sn }, { replace: true })
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  if (loading)
    return (
      <main className="mx-auto max-w-4xl px-4 sm:px-6">
        <Loading />
      </main>
    )
  if (loadError)
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Notice>{loadError}</Notice>
      </main>
    )

  const count = drafts.length
  const countOk = count >= LIMITS.minItems && count <= LIMITS.maxItems

  return (
    <main className="mx-auto max-w-4xl px-4 sm:px-6">
      <div className="pt-6">
        <h1 className="font-display text-[32px] leading-tight sm:text-[40px]">{sn ? '월드컵 수정' : '월드컵 만들기'}</h1>
      </div>

      <div className="mt-6 grid gap-5 border-2 border-ink bg-sheet p-4 sm:p-6">
        <label className="grid gap-1.5">
          <span className="flex justify-between text-[15px] font-bold">
            제목
            <span className={`font-normal tabular-nums ${title.length > LIMITS.title ? 'text-pink' : 'text-mute'}`}>
              {title.length}/{LIMITS.title}
            </span>
          </span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={LIMITS.title + 10}
            placeholder="예: 학교 앞 분식 월드컵"
            className="min-h-12 border-2 border-ink bg-white px-3 text-[17px] font-semibold focus-visible:outline-blue"
          />
        </label>
        <label className="grid gap-1.5">
          <span className="flex justify-between text-[15px] font-bold">
            설명 <span className="font-normal text-mute">(선택)</span>
            <span className={`ml-auto font-normal tabular-nums ${description.length > LIMITS.description ? 'text-pink' : 'text-mute'}`}>
              {description.length}/{LIMITS.description}
            </span>
          </span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            maxLength={LIMITS.description + 20}
            placeholder="어떤 기준으로 고르면 되는지 한 줄로"
            className="resize-y border-2 border-ink bg-white px-3 py-2 text-[15px]"
          />
        </label>
      </div>

      <section className="mt-8" aria-labelledby="items-h">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="items-h" className="text-[20px] font-bold">
            항목{' '}
            <span className={`tabular-nums ${countOk ? 'text-blue' : 'text-pink'}`}>
              {count}
            </span>
            <span className="text-[15px] font-semibold text-mute"> / {LIMITS.maxItems}</span>
          </h2>
          <p className="text-[13px] text-mute">최소 {LIMITS.minItems}개. 4·8·16·32·64강 중 항목 수에 맞는 판을 고를 수 있어요.</p>
        </div>

        <div className="mt-4 border-2 border-dashed border-ink bg-white/60 p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="blue" onClick={() => fileInput.current?.click()} disabled={count >= LIMITS.maxItems}>
              이미지 여러 장 올리기
            </Button>
            <Button
              onClick={() => setDrafts((ds) => [...ds, { key: newKey(), name: '', image: null, status: 'idle' }])}
              disabled={count >= LIMITS.maxItems}
            >
              이름만 추가
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </div>
          <p className="mt-3 text-[13px] leading-relaxed">
            파일 이름이 항목 이름으로 들어가요. 이미지는 긴 변 1024px 로 줄여서 올립니다.
            <br />
            <b>본인이 권리를 가지거나 공유 가능한 이미지만 올려주세요.</b>
          </p>
          {progress.total > 0 && (
            <div className="mt-3" role="status" aria-live="polite">
              <div className="flex justify-between text-[13px] font-semibold">
                <span>{progress.done < progress.total ? '이미지 올리는 중' : '이미지를 모두 올렸어요'}</span>
                <span className="tabular-nums">
                  {progress.done}/{progress.total}
                </span>
              </div>
              <div className="mt-1 h-2 bg-rule">
                <div className="h-full bg-blue transition-[width] motion-reduce:transition-none" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
              </div>
            </div>
          )}
        </div>

        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {drafts.map((d, i) => (
            <DraftRow
              key={d.key}
              index={i}
              draft={d}
              onName={(name) => patch(d.key, { name })}
              onRemove={() => setDrafts((ds) => ds.filter((x) => x.key !== d.key))}
              onReplace={(f) => replaceImage(d.key, f)}
              onClearImage={() => patch(d.key, { image: null, preview: undefined, status: 'idle', error: undefined })}
            />
          ))}
        </ul>
      </section>

      <div className="mt-8 grid gap-3">
        {error && <Notice>{error}</Notice>}
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="pink" className="min-h-13 px-7 text-[17px]" onClick={save} disabled={saving || uploading}>
            {saving ? '저장하는 중…' : sn ? '수정 저장' : '월드컵 공개하기'}
          </Button>
          <a {...linkProps(sn ? { view: 'detail', t: sn } : { view: 'home' })} className="px-3 py-2 font-semibold text-mute underline underline-offset-4 hover:text-ink">
            취소
          </a>
        </div>
      </div>
    </main>
  )
}

function DraftRow({
  index,
  draft,
  onName,
  onRemove,
  onReplace,
  onClearImage,
}: {
  index: number
  draft: Draft
  onName: (v: string) => void
  onRemove: () => void
  onReplace: (f: File | undefined) => void
  onClearImage: () => void
}) {
  const src = draft.status === 'uploading' ? draft.preview : (mediaUrl(draft.image) ?? (draft.status === 'error' ? draft.preview : undefined))
  const input = useRef<HTMLInputElement>(null)
  const tooLong = draft.name.length > LIMITS.itemName
  return (
    <li className="flex gap-3 border border-ink bg-sheet p-2.5">
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="relative h-[72px] w-[72px] shrink-0 overflow-hidden border border-ink bg-paper"
        aria-label={`${index + 1}번째 항목 이미지 ${draft.image ? '바꾸기' : '추가'}`}
      >
        {src ? (
          <img src={src} alt="" className={`h-full w-full object-cover ${draft.status === 'uploading' ? 'opacity-50' : ''}`} />
        ) : (
          <span className="halftone-ink block h-full w-full opacity-25" aria-hidden />
        )}
        {draft.status === 'uploading' && (
          <span className="absolute inset-x-0 bottom-0 bg-ink py-0.5 text-center text-[11px] font-bold text-paper">올리는 중</span>
        )}
        {!src && <span className="absolute inset-0 flex items-center justify-center text-[12px] font-bold">이미지</span>}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          onReplace(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
        <label className="grid gap-1">
          <span className="sr-only">{index + 1}번째 항목 이름</span>
          <input
            value={draft.name}
            onChange={(e) => onName(e.target.value)}
            placeholder={`항목 ${index + 1} 이름`}
            maxLength={LIMITS.itemName + 10}
            className={`min-h-10 w-full border-2 bg-white px-2.5 text-[15px] font-semibold ${tooLong || !draft.name.trim() ? 'border-pink' : 'border-ink'}`}
          />
        </label>
        <div className="flex flex-wrap items-center gap-x-3 text-[13px]">
          {draft.status === 'error' && <span className="text-[#c4006a]">{draft.error}</span>}
          {draft.image && (
            <button type="button" onClick={onClearImage} className="font-semibold text-mute underline hover:text-ink">
              이미지 빼기
            </button>
          )}
          <button type="button" onClick={onRemove} className="ml-auto font-semibold text-mute underline hover:text-ink">
            항목 삭제
          </button>
        </div>
      </div>
    </li>
  )
}

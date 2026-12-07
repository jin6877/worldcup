import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { addCounters, getTournament, mediaUrl } from '../api'
import { fmt, linkProps, navigate, pct, roundLabel, shareLink, shareUrl, shuffle } from '../lib'
import { ROUNDS, type Doc, type Item } from '../types'
import { Button, ItemArt, Loading, Notice, SplitCover } from './ui'

type Phase =
  | { kind: 'intro' }
  | { kind: 'play'; size: number; id: number }
  | { kind: 'done'; champion: Item; size: number }

export function useTournament(sn: number) {
  const [doc, setDoc] = useState<Doc | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    setDoc(null)
    setError(null)
    getTournament(sn)
      .then((d) => alive && setDoc(d))
      .catch((e: Error) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [sn])
  useEffect(() => {
    if (doc) document.title = `${doc.data.title} 이상형 월드컵 — BRAG`
  }, [doc])
  return { doc, setDoc, error }
}

export function TournamentPage({ sn }: { sn: number }) {
  const { doc, setDoc, error } = useTournament(sn)
  const [phase, setPhase] = useState<Phase>({ kind: 'intro' })

  useEffect(() => setPhase({ kind: 'intro' }), [sn])

  if (error)
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Notice>{error}</Notice>
        <a {...linkProps({ view: 'home' })} className="mt-6 inline-block font-bold underline">
          목록으로 돌아가기
        </a>
      </main>
    )
  if (!doc)
    return (
      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <Loading />
      </main>
    )

  if (phase.kind === 'play')
    return (
      <Duel
        key={phase.id}
        items={doc.data.items}
        size={phase.size}
        onQuit={() => setPhase({ kind: 'intro' })}
        onFinish={(champion, increments) => {
          setPhase({ kind: 'done', champion, size: phase.size })
          addCounters(doc.sn, increments)
            .then((r) => setDoc((d) => (d ? { ...d, counters: r.counters } : d)))
            .catch(() => {
              /* 집계 실패는 결과 화면에 영향 없음 */
            })
        }}
      />
    )

  if (phase.kind === 'done')
    return <Champion doc={doc} champion={phase.champion} onReplay={() => setPhase({ kind: 'play', size: phase.size, id: Date.now() })} />

  return <Intro doc={doc} onStart={(size) => setPhase({ kind: 'play', size, id: Date.now() })} />
}

/* ---------------- 시작 화면 ---------------- */

function ShareButton({ doc, variant = 'line' }: { doc: Doc; variant?: 'line' | 'pink' }) {
  const [msg, setMsg] = useState<string | null>(null)
  return (
    <span className="relative inline-flex">
      <Button
        variant={variant}
        onClick={async () => {
          const r = await shareLink(`${doc.data.title} 이상형 월드컵`, shareUrl(doc.sn))
          setMsg(r === 'copied' ? '링크를 복사했어요' : r === 'failed' ? '복사하지 못했어요. 주소창의 링크를 써 주세요.' : null)
          if (r !== 'shared') setTimeout(() => setMsg(null), 2400)
        }}
      >
        공유하기
      </Button>
      <span aria-live="polite" className="absolute top-full left-0 mt-1 text-[13px] whitespace-nowrap text-blue">
        {msg}
      </span>
    </span>
  )
}

function Intro({ doc, onStart }: { doc: Doc; onStart: (size: number) => void }) {
  const count = doc.data.items.length
  const options = ROUNDS.filter((r) => r <= count)
  const [size, setSize] = useState(options[options.length - 1] ?? 4)
  const plays = doc.counters.plays ?? 0

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="grid gap-8 pt-6 md:grid-cols-[1.1fr_1fr] md:gap-12">
        <SplitCover items={doc.data.items} className="aspect-[4/3] w-full" />
        <div className="flex flex-col">
          <h1 className="font-display text-[34px] leading-[1.1] sm:text-[44px]">{doc.data.title}</h1>
          {doc.data.description && <p className="mt-4 max-w-[36em] text-[16px] leading-relaxed">{doc.data.description}</p>}
          <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-1 text-[14px] text-mute">
            <div className="flex gap-1.5">
              <dt>플레이</dt>
              <dd className="font-bold text-ink">{fmt(plays)}판</dd>
            </div>
            <div className="flex gap-1.5">
              <dt>항목</dt>
              <dd className="font-bold text-ink">{count}개</dd>
            </div>
            <div className="flex gap-1.5">
              <dt>만든 사람</dt>
              <dd className="font-bold text-ink">{doc.ownerNickname}</dd>
            </div>
          </dl>

          <fieldset className="mt-8">
            <legend className="text-[15px] font-bold">몇 강으로 할까요?</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {options.map((r) => (
                <label key={r} className="cursor-pointer">
                  <input type="radio" name="round" value={r} checked={size === r} onChange={() => setSize(r)} className="peer sr-only" />
                  <span className="flex min-h-14 min-w-16 flex-col items-center justify-center border-2 border-ink px-3 peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ink">
                    <span className="font-display text-2xl leading-none">{r}</span>
                    <span className="text-xs font-bold">강</span>
                  </span>
                </label>
              ))}
            </div>
            {count > size && (
              <p className="mt-2 text-[13px] text-mute">
                {count}개 중 {size}개를 무작위로 뽑아 대진을 짭니다.
              </p>
            )}
          </fieldset>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button variant="pink" className="min-h-13 px-7 text-[17px]" onClick={() => onStart(size)}>
              {roundLabel(size)} 시작
            </Button>
            <a {...linkProps({ view: 'rank', t: doc.sn })} className="inline-flex min-h-11 items-center px-3 font-bold underline underline-offset-4">
              결과 랭킹
            </a>
            <ShareButton doc={doc} />
            {doc.mine && (
              <a {...linkProps({ view: 'edit', t: doc.sn })} className="inline-flex min-h-11 items-center px-3 font-bold text-blue underline underline-offset-4">
                수정
              </a>
            )}
          </div>
        </div>
      </div>
      <ReportLink />
    </main>
  )
}

export function ReportLink() {
  return (
    <p className="mt-16 border-t border-rule pt-4 text-[13px] text-mute">
      부적절한 이미지나 권리 침해가 있나요?{' '}
      <a href="/contact" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2 hover:text-ink">
        신고하기
      </a>
    </p>
  )
}

/* ---------------- 1:1 대결 ---------------- */

function Duel({
  items,
  size,
  onQuit,
  onFinish,
}: {
  items: Item[]
  size: number
  onQuit: () => void
  onFinish: (champion: Item, increments: Record<string, number>) => void
}) {
  const [bracket, setBracket] = useState(() => ({
    list: shuffle(items).slice(0, size),
    next: [] as Item[],
    idx: 0,
  }))
  const [picked, setPicked] = useState<0 | 1 | null>(null)
  const stats = useRef(new Map<number, { win: number; match: number }>())
  const reduce = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])

  const { list, next, idx } = bracket
  const a = list[idx * 2]
  const b = list[idx * 2 + 1]
  const matches = list.length / 2

  // 다음 대결 이미지 미리 받기
  useEffect(() => {
    for (const it of [list[idx * 2 + 2], list[idx * 2 + 3]]) {
      const src = mediaUrl(it?.image)
      if (src) new Image().src = src
    }
  }, [list, idx])

  const pick = useCallback(
    (side: 0 | 1) => {
      if (picked !== null || !a || !b) return
      setPicked(side)
      const winner = side === 0 ? a : b
      const loser = side === 0 ? b : a
      const s = stats.current
      const get = (id: number) => s.get(id) ?? s.set(id, { win: 0, match: 0 }).get(id)!
      get(winner.id).match++
      get(winner.id).win++
      get(loser.id).match++

      window.setTimeout(
        () => {
          const nextList = [...next, winner]
          if (idx + 1 < matches) {
            setBracket({ list, next: nextList, idx: idx + 1 })
          } else if (nextList.length === 1) {
            const inc: Record<string, number> = { plays: 1, [`champ:${winner.id}`]: 1 }
            for (const [id, v] of s) {
              if (v.win > 0) inc[`win:${id}`] = v.win
              if (v.match > 0) inc[`match:${id}`] = v.match
            }
            onFinish(winner, inc)
            return
          } else {
            setBracket({ list: nextList, next: [], idx: 0 })
          }
          setPicked(null)
        },
        reduce ? 140 : 520,
      )
    },
    [a, b, idx, list, matches, next, onFinish, picked, reduce],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault()
        pick(0)
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault()
        pick(1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pick])

  if (!a || !b) return null
  const label = roundLabel(list.length)

  return (
    <main className="fixed inset-x-0 top-0 bottom-[120px] z-30 flex flex-col bg-paper">
      {/* 진행 표시 */}
      <div className="flex items-center gap-3 border-b-2 border-ink px-3 py-2 sm:px-5">
        <h1 className="font-display text-[22px] leading-none sm:text-[26px]">{label}</h1>
        {matches > 1 && (
          <span className="text-[15px] font-bold tabular-nums" aria-label={`${matches}경기 중 ${idx + 1}번째`}>
            {idx + 1}/{matches}
          </span>
        )}
        <ol className="ml-1 hidden min-w-0 flex-1 gap-[3px] sm:flex" aria-hidden>
          {Array.from({ length: matches }, (_, i) => (
            <li key={i} className={`h-2.5 min-w-0 flex-1 max-w-6 ${i < idx ? 'bg-ink' : i === idx ? 'bg-pink' : 'bg-rule'}`} />
          ))}
        </ol>
        <span className="flex-1 sm:hidden" />
        <button type="button" onClick={onQuit} className="min-h-10 px-2 text-[14px] font-semibold text-mute hover:text-ink hover:underline">
          그만두기
        </button>
      </div>

      {/* 대결 판: 모바일 상하, 데스크톱 좌우 */}
      <div className="relative flex min-h-0 flex-1 flex-col md:flex-row" key={`${list.length}-${idx}`}>
        <DuelSide item={a} tone="blue" state={picked === null ? 'idle' : picked === 0 ? 'won' : 'lost'} onPick={() => pick(0)} first />
        <DuelSide item={b} tone="pink" state={picked === null ? 'idle' : picked === 1 ? 'won' : 'lost'} onPick={() => pick(1)} />
        {picked === null && (
          <div className="pointer-events-none absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
            <div className="vs-in flex h-[78px] w-[78px] -rotate-6 items-center justify-center border-2 border-ink bg-paper sm:h-[104px] sm:w-[104px]">
              <span className="misreg font-display text-[44px] leading-none sm:text-[60px]" data-text="VS">
                VS
              </span>
            </div>
          </div>
        )}
      </div>
      <p className="hidden py-1.5 text-center text-[12px] text-mute md:block">방향키 ← → 로도 고를 수 있어요</p>
    </main>
  )
}

function DuelSide({
  item,
  tone,
  state,
  onPick,
  first = false,
}: {
  item: Item
  tone: 'blue' | 'pink'
  state: 'idle' | 'won' | 'lost'
  onPick: () => void
  first?: boolean
}) {
  const src = mediaUrl(item.image)
  const toneBg = tone === 'blue' ? 'bg-blue' : 'bg-pink'
  // 모바일: 위 판은 이름표를 위쪽에, 아래 판은 아래쪽에 (가운데 VS 를 피해서)
  const plate = first
    ? 'top-0 left-0 md:top-auto md:bottom-0'
    : 'bottom-0 right-0 md:left-auto md:right-0'
  return (
    <button
      type="button"
      onClick={onPick}
      data-state={state}
      disabled={state !== 'idle'}
      aria-label={`${item.name} 선택`}
      className={`duel-side group relative min-h-0 flex-1 basis-0 cursor-pointer overflow-hidden ${toneBg} ${
        first ? 'border-b-2 border-ink md:border-r-2 md:border-b-0' : ''
      } focus-visible:z-20 focus-visible:outline-offset-[-6px] disabled:cursor-default`}
    >
      {src ? (
        <>
          {/* 같은 사진을 흑백으로 깔고 판 색을 곱해 듀오톤 배경 */}
          <img src={src} alt="" aria-hidden className="duel-bg absolute inset-0 h-full w-full scale-110 object-cover opacity-70" />
          <span className={`absolute inset-0 ${toneBg} mix-blend-multiply`} aria-hidden />
          <img
            src={src}
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full object-contain p-3 pt-12 pb-14 transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none sm:p-6 sm:pb-20 md:pt-6"
          />
        </>
      ) : (
        <ItemArt item={item} tone={tone} textSize="text-[clamp(32px,7vw,88px)]" />
      )}
      {src && (
        <span
          className={`absolute ${plate} max-w-[92%] px-3 py-2 text-left sm:px-5 sm:py-3 ${
            tone === 'blue' ? 'bg-blue text-white' : 'bg-pink text-ink'
          } border-ink ${first ? 'border-r-2 border-b-2 md:border-t-2 md:border-b-0' : 'border-t-2 border-l-2'}`}
        >
          <span className="font-display block text-[clamp(22px,4.2vw,44px)] leading-[1.08] break-words">{item.name}</span>
        </span>
      )}
      {state === 'won' && (
        <span className="stamp-in absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 border-4 border-ink bg-paper px-4 py-1 font-display text-[clamp(28px,5vw,52px)] text-ink">
          진출
        </span>
      )}
    </button>
  )
}

/* ---------------- 우승 ---------------- */

function Champion({ doc, champion, onReplay }: { doc: Doc; champion: Item; onReplay: () => void }) {
  const champ = doc.counters[`champ:${champion.id}`]
  const plays = doc.counters.plays
  const hasStats = typeof champ === 'number' && typeof plays === 'number' && plays > 0
  const src = mediaUrl(champion.image)

  return (
    <main className="mx-auto max-w-5xl px-4 sm:px-6">
      <div className="grid items-center gap-8 pt-6 md:grid-cols-[1fr_1fr] md:gap-12">
        <div className="relative mx-auto w-full max-w-[420px]">
          {/* 판이 어긋난 액자: 블루·핑크 판을 엇갈려 찍는다 */}
          <div className="absolute inset-0 translate-x-3 translate-y-3 bg-pink" aria-hidden />
          <div className="absolute inset-0 -translate-x-2 -translate-y-2 bg-blue mix-blend-multiply" aria-hidden />
          <div className="relative aspect-[4/5] overflow-hidden border-2 border-ink bg-sheet">
            {src ? <ItemArt item={champion} tone="blue" fit="contain" /> : <ItemArt item={champion} tone="blue" textSize="text-5xl" />}
          </div>
          <span className="stamp-in absolute -top-5 -left-3 border-4 border-ink bg-paper px-4 py-1 font-display text-[40px] leading-tight sm:-left-6 sm:text-[48px]">
            우승
          </span>
        </div>

        <div>
          <p className="text-[15px] font-bold text-mute">{doc.data.title}</p>
          <h1 className="mt-2 font-display text-[clamp(40px,7vw,72px)] leading-[1.02] break-words">{champion.name}</h1>
          <p className="mt-5 min-h-[3em] text-[16px] leading-relaxed" aria-live="polite">
            {hasStats ? (
              <>
                지금까지 <b>{fmt(plays)}</b>판 중 <b>{fmt(champ)}</b>번 우승했어요.
                <br />
                우승률 <b className="font-display text-[26px] text-blue">{pct(champ / plays)}</b>
              </>
            ) : (
              <span className="text-mute">다른 사람들의 선택을 집계하는 중…</span>
            )}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ShareButton doc={doc} variant="pink" />
            <Button onClick={() => navigate({ view: 'rank', t: doc.sn })}>결과 랭킹 보기</Button>
            <Button onClick={onReplay}>다시하기</Button>
          </div>
          <a {...linkProps({ view: 'home' })} className="mt-6 inline-block text-[14px] font-semibold underline underline-offset-4">
            다른 월드컵 하러 가기
          </a>
        </div>
      </div>
      <ReportLink />
    </main>
  )
}

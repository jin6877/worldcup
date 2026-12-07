import { useEffect, useState } from 'react'
import { listTournaments, type Sort } from '../api'
import { fmt, linkProps } from '../lib'
import type { Doc } from '../types'
import { Button, Loading, Notice, SplitCover } from './ui'

export function Home() {
  const [sort, setSort] = useState<Sort>('popular')
  const [items, setItems] = useState<Doc[]>([])
  const [page, setPage] = useState(0)
  const [hasNext, setHasNext] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    document.title = '이상형 월드컵 — BRAG'
  }, [])

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)
    listTournaments(sort, page)
      .then((r) => {
        if (!alive) return
        setItems((prev) => (page === 0 ? r.items : [...prev, ...r.items]))
        setHasNext(r.hasNext)
      })
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [sort, page])

  const changeSort = (s: Sort) => {
    if (s === sort) return
    setItems([])
    setPage(0)
    setSort(s)
  }

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="pt-6 pb-8">
        <h1 className="max-w-[14em] text-[22px] leading-snug font-bold sm:text-[26px]">
          둘 중 하나만 남기세요. 마지막까지 남은 게 당신의 취향입니다.
        </h1>
      </section>

      <div role="tablist" aria-label="정렬" className="flex gap-6 border-b border-rule">
        {(
          [
            ['popular', '인기순'],
            ['recent', '최신순'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={sort === key}
            onClick={() => changeSort(key)}
            className={`-mb-px border-b-4 pb-2 text-[17px] font-bold ${sort === key ? 'border-pink text-ink' : 'border-transparent text-mute hover:text-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-6">
          <Notice>{error}</Notice>
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="py-16">
          <p className="font-display text-2xl">아직 월드컵이 없어요</p>
          <p className="mt-2 text-mute">첫 번째 대진표를 직접 짜 보세요.</p>
          <a {...linkProps({ view: 'new' })} className="mt-5 inline-block border-2 border-ink bg-pink px-4 py-2 font-bold">
            월드컵 만들기
          </a>
        </div>
      )}

      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
        {items.map((d) => (
          <TournamentCard key={d.sn} doc={d} />
        ))}
      </ul>

      {loading && <Loading />}
      {!loading && hasNext && (
        <div className="mt-10 flex justify-center">
          <Button onClick={() => setPage((p) => p + 1)}>더 보기</Button>
        </div>
      )}
    </main>
  )
}

export function TournamentCard({ doc, children }: { doc: Doc; children?: React.ReactNode }) {
  const plays = doc.counters.plays ?? 0
  return (
    <li className="min-w-0">
      <a {...linkProps({ view: 'detail', t: doc.sn })} className="group block">
        <SplitCover items={doc.data.items} className="aspect-[4/3] w-full" />
        <h2 className="mt-3 line-clamp-2 text-[16px] leading-snug font-bold group-hover:underline sm:text-[17px]">
          {doc.data.title}
        </h2>
      </a>
      <p className="mt-1.5 flex flex-wrap gap-x-3 text-[13px] text-mute">
        <span>
          <b className="font-bold text-blue">{fmt(plays)}</b>판
        </span>
        <span>{doc.data.items.length}개 항목</span>
        <span className="max-w-full truncate">{doc.ownerNickname}</span>
      </p>
      {children}
    </li>
  )
}

import { useEffect, useState } from 'react'
import { deleteTournament, listTournaments } from '../api'
import { linkProps, useAuth } from '../lib'
import type { Doc } from '../types'
import { LoginGate } from './Header'
import { TournamentCard } from './Home'
import { Button, Loading, Notice } from './ui'

export function MinePage() {
  const auth = useAuth()
  useEffect(() => {
    document.title = '내 월드컵 — BRAG'
  }, [])
  if (auth.status === 'loading')
    return (
      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <Loading />
      </main>
    )
  if (auth.status === 'out') return <LoginGate next={{ view: 'mine' }} />
  return <Mine />
}

function Mine() {
  const [items, setItems] = useState<Doc[]>([])
  const [page, setPage] = useState(0)
  const [hasNext, setHasNext] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<number | null>(null)

  useEffect(() => {
    let alive = true
    setLoading(true)
    listTournaments('recent', page, { mine: true })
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
  }, [page])

  async function remove(d: Doc) {
    if (!window.confirm(`'${d.data.title}' 을(를) 삭제할까요? 플레이 기록도 함께 사라지고 되돌릴 수 없어요.`)) return
    setBusy(d.sn)
    setError(null)
    try {
      await deleteTournament(d.sn)
      setItems((xs) => xs.filter((x) => x.sn !== d.sn))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3 pt-6">
        <h1 className="font-display text-[32px] leading-tight sm:text-[40px]">내 월드컵</h1>
        <a {...linkProps({ view: 'new' })} className="border-2 border-ink bg-pink px-4 py-2 font-bold hover:bg-[#ff5aa9]">
          새로 만들기
        </a>
      </div>
      {error && (
        <div className="mt-5">
          <Notice>{error}</Notice>
        </div>
      )}
      {!loading && items.length === 0 && !error && (
        <p className="py-12 text-mute">아직 만든 월드컵이 없어요. 사진 몇 장이면 바로 만들 수 있어요.</p>
      )}
      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
        {items.map((d) => (
          <TournamentCard key={d.sn} doc={d}>
            <div className="mt-2 flex gap-2">
              <a {...linkProps({ view: 'edit', t: d.sn })} className="inline-flex min-h-10 items-center border-2 border-ink px-3 text-[14px] font-bold hover:bg-ink/5">
                수정
              </a>
              <Button className="min-h-10 px-3 text-[14px]" onClick={() => remove(d)} disabled={busy === d.sn}>
                {busy === d.sn ? '삭제 중…' : '삭제'}
              </Button>
            </div>
          </TournamentCard>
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

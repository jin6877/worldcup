import { fmt, linkProps, pct } from '../lib'
import { Loading, Notice, ItemArt } from './ui'
import { ReportLink, useTournament } from './Tournament'

export function RankPage({ sn }: { sn: number }) {
  const { doc, error } = useTournament(sn)

  if (error)
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Notice>{error}</Notice>
      </main>
    )
  if (!doc)
    return (
      <main className="mx-auto max-w-5xl px-4 sm:px-6">
        <Loading />
      </main>
    )

  const c = doc.counters
  const plays = c.plays ?? 0
  const rows = doc.data.items
    .map((it) => {
      const champ = c[`champ:${it.id}`] ?? 0
      const win = c[`win:${it.id}`] ?? 0
      const match = c[`match:${it.id}`] ?? 0
      return { it, champ, champRate: plays ? champ / plays : 0, winRate: match ? win / match : 0, match }
    })
    .sort((x, y) => y.champ - x.champ || y.winRate - x.winRate || y.match - x.match)
  const maxChampRate = Math.max(...rows.map((r) => r.champRate), 0.0001)

  return (
    <main className="mx-auto max-w-5xl px-4 sm:px-6">
      <div className="pt-6">
        <a {...linkProps({ view: 'detail', t: doc.sn })} className="text-[14px] font-semibold text-mute hover:text-ink hover:underline">
          {doc.data.title}
        </a>
        <h1 className="mt-1 font-display text-[32px] leading-tight sm:text-[40px]">결과 랭킹</h1>
        <p className="mt-2 text-[15px] text-mute">
          지금까지 <b className="text-ink">{fmt(plays)}</b>판이 끝까지 치러졌어요.
        </p>
      </div>

      <div className="mt-6 hidden grid-cols-[3rem_1fr_9rem_9rem_7rem] gap-4 border-b-2 border-ink pb-2 text-[13px] font-bold text-mute md:grid">
        <span>순위</span>
        <span>항목</span>
        <span>우승 횟수</span>
        <span>우승 비율</span>
        <span>1:1 승률</span>
      </div>

      {plays === 0 && (
        <p className="py-10 text-mute">아직 완주한 판이 없어요. 첫 판의 주인공이 되어 보세요.</p>
      )}

      <ol>
        {rows.map((r, i) => (
          <li
            key={r.it.id}
            className="grid grid-cols-[2.25rem_1fr] items-center gap-x-3 gap-y-2 border-b border-rule py-3 md:grid-cols-[3rem_1fr_9rem_9rem_7rem] md:gap-4"
          >
            <span className={`font-display text-[22px] leading-none ${i === 0 && r.champ > 0 ? 'text-pink' : ''}`}>{i + 1}</span>
            <span className="flex min-w-0 items-center gap-3">
              <span className="h-12 w-12 shrink-0 overflow-hidden border border-ink">
                <ItemArt item={r.it} tone={i % 2 ? 'pink' : 'blue'} textSize="text-[10px]" />
              </span>
              <span className="truncate font-bold">{r.it.name}</span>
            </span>

            <span className="col-start-2 grid grid-cols-3 gap-3 text-[13px] md:col-start-auto md:contents md:text-[15px]">
              <span>
                <span className="text-mute md:hidden">우승 </span>
                <b className="tabular-nums">{fmt(r.champ)}</b>회
              </span>
              <span>
                <span className="text-mute md:hidden">비율 </span>
                <b className="tabular-nums">{pct(r.champRate)}</b>
                <span className="mt-1 block h-2 bg-rule" aria-hidden>
                  <span className="block h-full bg-blue" style={{ width: `${(r.champRate / maxChampRate) * 100}%` }} />
                </span>
              </span>
              <span>
                <span className="text-mute md:hidden">1:1 </span>
                <b className="tabular-nums">{r.match ? pct(r.winRate) : '—'}</b>
                <span className="mt-1 block h-2 bg-rule" aria-hidden>
                  <span className="block h-full bg-pink" style={{ width: `${r.winRate * 100}%` }} />
                </span>
              </span>
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-8">
        <a {...linkProps({ view: 'detail', t: doc.sn })} className="inline-block border-2 border-ink bg-pink px-5 py-2.5 font-bold hover:bg-[#ff5aa9]">
          나도 해 보기
        </a>
      </div>
      <ReportLink />
    </main>
  )
}

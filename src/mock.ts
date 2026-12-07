// VITE_MOCK=1 일 때만 동적 import 되는 인메모리 목 API. 운영 빌드에서는 로드되지 않는다.
// 비로그인 상태를 보고 싶으면 콘솔에서 localStorage.setItem('worldcup:mock-out','1') 후 새로고침.
import type { Doc, TournamentData } from './types'

type Res = { status: number; json: unknown }
const ok = (data: unknown, status = 200): Res => ({ status, json: { success: true, data } })
const fail = (status: number, code: string, message: string): Res => ({
  status,
  json: { success: false, error: { code, message } },
})

const ME = { id: 7, nickname: '민트초코반대', profileImageUrl: null, role: 'USER' }
const loggedIn = () => localStorage.getItem('worldcup:mock-out') !== '1'

// 단색 2판 리소 인쇄 느낌의 샘플 이미지 (SVG → blob URL)
function art(seed: number, a: string, b: string): string {
  const r = (n: number) => {
    const x = Math.sin(seed * 999 + n * 77) * 10000
    return x - Math.floor(x)
  }
  const cx = 30 + r(1) * 40
  const cy = 30 + r(2) * 40
  const rad = 22 + r(3) * 18
  const rot = Math.round(r(4) * 90)
  const dots = Array.from({ length: 9 }, (_, i) =>
    Array.from({ length: 9 }, (_, j) => `<circle cx="${6 + i * 11}" cy="${6 + j * 11}" r="${1 + r(i * 9 + j) * 2.4}"/>`).join(''),
  ).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice">
<rect width="100" height="125" fill="${a}"/>
<g fill="${b}" opacity=".9" transform="rotate(${rot} 50 62)">${dots}</g>
<circle cx="${cx}" cy="${cy + 20}" r="${rad}" fill="#fff" opacity=".85"/>
<rect x="${10 + r(5) * 30}" y="${60 + r(6) * 30}" width="${40 + r(7) * 30}" height="${14 + r(8) * 10}" fill="${b}" style="mix-blend-mode:multiply" transform="rotate(${rot - 45} 50 62)"/>
</svg>`
  return URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
}

const PAIRS: [string, string][] = [
  ['#F7C948', '#E2475B'],
  ['#9AD0C2', '#2E4FC7'],
  ['#FF9F80', '#5A2A8C'],
  ['#C4E86B', '#1F7A5A'],
  ['#FFD6E8', '#FF3D9A'],
  ['#BFD7FF', '#1B1630'],
  ['#FFB347', '#7A3B12'],
  ['#E6D7FF', '#2E4FC7'],
]

function make(names: string[], withImg: (i: number) => boolean, seedBase: number) {
  return names.map((name, i) => {
    const [a, b] = PAIRS[(i + seedBase) % PAIRS.length]
    return { id: i + 1, name, image: withImg(i) ? art(seedBase * 100 + i, a, b) : null }
  })
}

function counters(itemCount: number, plays: number, seed: number) {
  const c: Record<string, number> = { plays }
  let left = plays
  for (let i = 1; i <= itemCount; i++) {
    const w = Math.max(0, Math.round((Math.sin(seed + i * 1.7) + 1) * 3 * (itemCount - i + 3)))
    const champ = i === itemCount ? left : Math.min(left, Math.round(plays * (w / (itemCount * 14))))
    left -= champ
    if (champ) c[`champ:${i}`] = champ
    const match = Math.round(plays * (1.2 + ((i * 7) % 5) / 3))
    c[`match:${i}`] = match
    c[`win:${i}`] = Math.round(match * (0.25 + ((Math.sin(seed * i) + 1) / 2) * 0.6))
  }
  return c
}

let nextSn = 105
const now = Date.now()
const iso = (minsAgo: number) => new Date(now - minsAgo * 60000).toISOString()

const docs: Doc[] = [
  {
    sn: 101,
    data: {
      title: '분식 최강자 월드컵',
      description: '학교 앞 분식집 메뉴판 그대로. 하나만 남긴다면?',
      items: make(
        ['떡볶이', '순대', '김밥', '튀김', '라볶이', '쫄면', '어묵', '군만두', '참치김밥', '치즈떡볶이', '컵떡', '김말이', '오징어튀김', '비빔만두', '우동', '돈가스'],
        () => true,
        1,
      ),
    },
    ownerSn: 3,
    ownerNickname: '떡순튀',
    mine: false,
    counters: {},
    createdAt: iso(60 * 30),
    updatedAt: iso(60 * 30),
  },
  {
    sn: 102,
    data: {
      title: '올여름 휴가지 월드컵',
      description: '국내 한정. 비행기 타는 곳은 다음 판에.',
      items: make(['제주 협재', '강릉 안목', '부산 영도', '여수 밤바다', '양양 서피비치', '통영 동피랑', '가평 계곡', '남해 독일마을'], () => true, 3),
    },
    ownerSn: 7,
    ownerNickname: ME.nickname,
    mine: true,
    counters: {},
    createdAt: iso(60 * 5),
    updatedAt: iso(60 * 5),
  },
  {
    sn: 103,
    data: {
      title: '편의점 라면 월드컵',
      items: make(['신라면', '진라면 매운맛', '너구리', '짜파게티', '불닭볶음면', '육개장 사발', '안성탕면', '삼양라면'], (i) => i % 2 === 0, 5),
    },
    ownerSn: 9,
    ownerNickname: '국물파',
    mine: false,
    counters: {},
    createdAt: iso(60 * 2),
    updatedAt: iso(60 * 2),
  },
  {
    sn: 104,
    data: {
      title: '출근길 플레이리스트 월드컵',
      description: '이미지 없이 이름만으로도 됩니다.',
      items: make(['밤양갱', 'Hype Boy', '사건의 지평선', 'Ditto', '봄날', '좋은 날', '첫눈', 'Love wins all'], () => false, 0),
    },
    ownerSn: 7,
    ownerNickname: ME.nickname,
    mine: true,
    counters: {},
    createdAt: iso(20),
    updatedAt: iso(20),
  },
]
docs[0].counters = counters(16, 4812, 1)
docs[1].counters = counters(8, 1290, 2)
docs[2].counters = counters(8, 2733, 3)
docs[3].counters = counters(8, 41, 4)

const view = (d: Doc, fields?: string[]): Doc => {
  const mine = loggedIn() && d.ownerSn === ME.id
  const counters = fields ? Object.fromEntries(fields.map((f) => [f, d.counters[f] ?? 0])) : { ...d.counters }
  return { ...d, mine, counters, data: structuredClone(d.data) }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function mockFetch(method: string, path: string, body?: unknown): Promise<Res> {
  await sleep(method === 'GET' ? 180 : 320)
  const url = new URL(path, 'http://mock')
  const p = url.pathname

  if (p === '/auth/me') return loggedIn() ? ok(ME) : fail(401, 'AUTH_REQUIRED', '로그인이 필요합니다.')
  if (p === '/auth/refresh') return loggedIn() ? ok(null) : fail(401, 'AUTH_REQUIRED', '로그인이 필요합니다.')

  if (p === '/uploads/images' && method === 'POST') {
    if (!loggedIn()) return fail(401, 'AUTH_REQUIRED', '로그인이 필요합니다.')
    await sleep(400)
    const file = (body as FormData).get('file') as Blob
    return ok({ url: URL.createObjectURL(file) })
  }

  const base = '/public/app-data/worldcup/tournament'
  if (!p.startsWith(base)) return fail(404, 'NOT_FOUND', '없는 경로입니다.')
  const rest = p.slice(base.length).split('/').filter(Boolean)

  if (rest.length === 0 && method === 'GET') {
    const sort = url.searchParams.get('sort')
    const page = Number(url.searchParams.get('page') ?? 0)
    const size = Number(url.searchParams.get('size') ?? 20)
    const fields = (url.searchParams.get('fields') ?? '').split(',').filter(Boolean)
    let list = [...docs]
    if (url.searchParams.get('mine') === 'true') {
      if (!loggedIn()) return fail(401, 'AUTH_REQUIRED', '로그인이 필요합니다.')
      list = list.filter((d) => d.ownerSn === ME.id)
    }
    if (sort === 'counter') {
      const f = url.searchParams.get('sortField') ?? 'plays'
      list.sort((a, b) => (b.counters[f] ?? 0) - (a.counters[f] ?? 0))
    } else list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    const items = list.slice(page * size, page * size + size).map((d) => view(d, fields))
    return ok({ items, page, size, hasNext: (page + 1) * size < list.length })
  }

  if (rest.length === 0 && method === 'POST') {
    if (!loggedIn()) return fail(401, 'AUTH_REQUIRED', '로그인이 필요합니다.')
    const data = (body as { data: TournamentData }).data
    const d: Doc = {
      sn: nextSn++,
      data: structuredClone(data),
      ownerSn: ME.id,
      ownerNickname: ME.nickname,
      mine: true,
      counters: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    docs.push(d)
    return ok(view(d), 201)
  }

  const sn = Number(rest[0])
  const doc = docs.find((d) => d.sn === sn)
  if (!doc) return fail(404, 'NOT_FOUND', '월드컵을 찾을 수 없습니다.')

  if (rest.length === 1) {
    if (method === 'GET') return ok(view(doc))
    if (!loggedIn()) return fail(401, 'AUTH_REQUIRED', '로그인이 필요합니다.')
    if (doc.ownerSn !== ME.id) return fail(403, 'ACCESS_DENIED', '작성자만 수정할 수 있습니다.')
    if (method === 'PUT') {
      doc.data = structuredClone((body as { data: TournamentData }).data)
      doc.updatedAt = new Date().toISOString()
      return ok(view(doc))
    }
    if (method === 'DELETE') {
      docs.splice(docs.indexOf(doc), 1)
      return { status: 204, json: null }
    }
  }

  if (rest[1] === 'counters' && method === 'POST') {
    const inc = (body as { increments: Record<string, number> }).increments
    for (const [k, v] of Object.entries(inc)) doc.counters[k] = (doc.counters[k] ?? 0) + v
    return ok({ counters: { ...doc.counters } })
  }

  return fail(405, 'METHOD_NOT_ALLOWED', '지원하지 않는 요청입니다.')
}

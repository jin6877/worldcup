// brag 백엔드 API 호출은 전부 이 파일을 거친다 (same-origin, 상대경로 /api).
import type { Doc, Me, PageResult, TournamentData } from './types'

const API = '/api'
const BASE = '/public/app-data/worldcup/tournament'

export const IS_MOCK = import.meta.env.VITE_MOCK === '1'
export const MEDIA_BASE: string = import.meta.env.VITE_MEDIA_BASE ?? '/files/community'

export class ApiError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

type RawResult = { status: number; json: unknown }

async function rawFetch(method: string, path: string, body?: unknown): Promise<RawResult> {
  if (IS_MOCK) {
    const mock = await import('./mock')
    return mock.mockFetch(method, path, body)
  }
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  const res = await fetch(API + path, {
    method,
    credentials: 'include',
    headers: body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
  })
  let json: unknown = null
  if (res.status !== 204) {
    try {
      json = await res.json()
    } catch {
      json = null
    }
  }
  return { status: res.status, json }
}

const FALLBACK_MESSAGE: Record<number, string> = {
  400: '입력값을 다시 확인해 주세요.',
  401: 'BRAG 계정으로 로그인해야 합니다.',
  403: '이 작업을 할 권한이 없습니다.',
  404: '월드컵을 찾을 수 없습니다. 삭제되었을 수 있어요.',
  413: '데이터가 너무 큽니다. 항목이나 설명을 줄여 주세요.',
  429: '요청이 너무 잦습니다. 잠시 후 다시 시도해 주세요.',
}

let refreshing: Promise<boolean> | null = null
function refreshToken(): Promise<boolean> {
  if (!refreshing) {
    refreshing = rawFetch('POST', '/auth/refresh')
      .then((r) => r.status >= 200 && r.status < 300)
      .catch(() => false)
      .finally(() => {
        setTimeout(() => (refreshing = null), 0)
      })
  }
  return refreshing
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let r: RawResult
  try {
    r = await rawFetch(method, path, body)
    if (r.status === 401 && !path.startsWith('/auth/')) {
      if (await refreshToken()) r = await rawFetch(method, path, body)
    }
  } catch {
    throw new ApiError(0, 'NETWORK', '서버에 연결하지 못했습니다. 네트워크를 확인해 주세요.')
  }
  const json = r.json as { success?: boolean; data?: T; error?: { code?: string; message?: string } } | null
  if (r.status < 200 || r.status >= 300 || json?.success === false) {
    throw new ApiError(
      r.status,
      json?.error?.code ?? 'ERROR',
      json?.error?.message ?? FALLBACK_MESSAGE[r.status] ?? `요청에 실패했습니다 (${r.status}).`,
    )
  }
  return (json?.data ?? null) as T
}

/* ---------- 인증 (brag 계정 공유) ---------- */

export async function fetchMe(): Promise<Me | null> {
  let r = await rawFetch('GET', '/auth/me').catch(() => null)
  if (r && r.status === 401) {
    if (await refreshToken()) r = await rawFetch('GET', '/auth/me').catch(() => null)
  }
  if (!r || r.status !== 200) return null
  const json = r.json as { success?: boolean; data?: Me } | null
  return json?.success === false ? null : (json?.data ?? null)
}

export function loginUrl(nextPath: string): string {
  return '/login?next=' + encodeURIComponent(nextPath)
}

/* ---------- 이미지 업로드 ---------- */

export async function uploadImage(file: Blob, filename = 'image.jpg'): Promise<string> {
  const fd = new FormData()
  fd.append('file', file, filename)
  fd.append('menu', 'apps')
  const data = await request<{ url: string }>('POST', '/uploads/images', fd)
  return data.url
}

/** 저장된 이미지 값 → 표시용 URL. 허용되지 않는 스킴이면 null(렌더 안 함). */
export function mediaUrl(v: string | null | undefined): string | null {
  if (!v) return null
  const s = v.trim()
  if (/^https?:\/\/[^\s<>"]+$/i.test(s)) return s
  if (IS_MOCK && s.startsWith('blob:')) return s
  if (s.startsWith('/') && !s.startsWith('//') && !/[\s<>"]/.test(s)) return MEDIA_BASE + s
  return null
}

/* ---------- 월드컵 문서 / 카운터 ---------- */

export type Sort = 'popular' | 'recent'

export function listTournaments(sort: Sort, page: number, opts: { mine?: boolean; size?: number } = {}) {
  const q = new URLSearchParams()
  if (sort === 'popular') {
    q.set('sort', 'counter')
    q.set('sortField', 'plays')
  } else {
    q.set('sort', 'recent')
  }
  q.set('fields', 'plays')
  q.set('page', String(page))
  q.set('size', String(opts.size ?? 20))
  if (opts.mine) q.set('mine', 'true')
  return request<PageResult>('GET', `${BASE}?${q.toString()}`)
}

export const getTournament = (sn: number) => request<Doc>('GET', `${BASE}/${sn}`)
export const createTournament = (data: TournamentData) => request<Doc>('POST', BASE, { data })
export const updateTournament = (sn: number, data: TournamentData) => request<Doc>('PUT', `${BASE}/${sn}`, { data })
export const deleteTournament = (sn: number) => request<null>('DELETE', `${BASE}/${sn}`)

export function addCounters(sn: number, increments: Record<string, number>) {
  return request<{ counters: Record<string, number> }>('POST', `${BASE}/${sn}/counters`, { increments })
}

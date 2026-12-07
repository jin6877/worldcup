import { useEffect, useState, useSyncExternalStore } from 'react'
import { fetchMe } from './api'
import type { Me } from './types'

/* ---------- 쿼리 파라미터 라우팅 ---------- */

export type Route =
  | { view: 'home' }
  | { view: 'detail'; t: number }
  | { view: 'rank'; t: number }
  | { view: 'new' }
  | { view: 'edit'; t: number }
  | { view: 'mine' }

export const APP_BASE = import.meta.env.BASE_URL // 운영: /apps/worldcup/

export function parseRoute(search: string): Route {
  const q = new URLSearchParams(search)
  const view = q.get('view')
  const tRaw = q.get('t')
  const t = tRaw && /^\d{1,12}$/.test(tRaw) ? Number(tRaw) : null
  if (view === 'new') return { view: 'new' }
  if (view === 'mine') return { view: 'mine' }
  if (view === 'edit' && t) return { view: 'edit', t }
  if (view === 'rank' && t) return { view: 'rank', t }
  if (t) return { view: 'detail', t }
  return { view: 'home' }
}

export function routeHref(r: Route): string {
  const q = new URLSearchParams()
  if ('t' in r) q.set('t', String(r.t))
  if (r.view !== 'home' && r.view !== 'detail') q.set('view', r.view)
  const s = q.toString()
  return APP_BASE + (s ? `?${s}` : '')
}

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
window.addEventListener('popstate', emit)

export function navigate(r: Route, opts: { replace?: boolean } = {}) {
  const href = routeHref(r)
  if (opts.replace) history.replaceState(null, '', href)
  else history.pushState(null, '', href)
  window.scrollTo(0, 0)
  emit()
}

export function useRoute(): Route {
  const search = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => location.search,
  )
  return parseRoute(search)
}

/** <a> 클릭을 SPA 이동으로 가로채는 핸들러 (새 탭/수정키 클릭은 브라우저에 맡김) */
export function linkProps(r: Route) {
  return {
    href: routeHref(r),
    onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      navigate(r)
    },
  }
}

export function shareUrl(sn: number): string {
  return `${location.origin}${APP_BASE}?t=${sn}`
}

/* ---------- 로그인 상태 (brag 계정 공유) ---------- */

type AuthState = { status: 'loading' } | { status: 'in'; me: Me } | { status: 'out' }
let authCache: Promise<Me | null> | null = null

export function useAuth(): AuthState {
  const [s, setS] = useState<AuthState>({ status: 'loading' })
  useEffect(() => {
    let alive = true
    if (!authCache) authCache = fetchMe().catch(() => null)
    authCache.then((me) => alive && setS(me ? { status: 'in', me } : { status: 'out' }))
    return () => {
      alive = false
    }
  }, [])
  return s
}

/* ---------- 공유 ---------- */

export async function shareLink(title: string, url: string): Promise<'shared' | 'copied' | 'failed'> {
  if (navigator.share) {
    try {
      await navigator.share({ title, url })
      return 'shared'
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return 'shared'
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    return 'copied'
  } catch {
    return 'failed'
  }
}

/* ---------- 이미지 리사이즈: 긴 변 1024px JPEG(0.85) ---------- */

export async function resizeImage(file: File, max = 1024, quality = 0.85): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => null)
  let w: number, h: number, source: CanvasImageSource
  if (bitmap) {
    w = bitmap.width
    h = bitmap.height
    source = bitmap
  } else {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.src = url
    await img.decode()
    w = img.naturalWidth
    h = img.naturalHeight
    source = img
    URL.revokeObjectURL(url)
  }
  const scale = Math.min(1, max / Math.max(w, h))
  const cw = Math.max(1, Math.round(w * scale))
  const ch = Math.max(1, Math.round(h * scale))
  const canvas = document.createElement('canvas')
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff' // 투명 PNG 가 JPEG 에서 검게 나오지 않게
  ctx.fillRect(0, 0, cw, ch)
  ctx.drawImage(source, 0, 0, cw, ch)
  bitmap?.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('이미지를 변환하지 못했습니다.'))), 'image/jpeg', quality),
  )
}

export function nameFromFile(name: string, max: number): string {
  return name
    .replace(/\.[^.]+$/, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const fmt = (n: number) => n.toLocaleString('ko-KR')
export const pct = (n: number) => (Number.isFinite(n) ? `${Math.round(n * 1000) / 10}%` : '0%')

export function roundLabel(n: number) {
  return n === 2 ? '결승' : `${n}강`
}

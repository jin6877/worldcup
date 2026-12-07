import type { ReactNode } from 'react'
import { mediaUrl } from '../api'
import type { Item } from '../types'

export type Tone = 'blue' | 'pink'

/** 항목 그림. 이미지가 없거나 허용되지 않는 스킴이면 이름을 크게 찍은 단색 판으로 대신한다. */
export function ItemArt({
  item,
  tone,
  fit = 'cover',
  className = '',
  textSize = 'text-2xl',
}: {
  item: Pick<Item, 'name' | 'image'>
  tone: Tone
  fit?: 'cover' | 'contain'
  className?: string
  textSize?: string
}) {
  const src = mediaUrl(item.image)
  if (src) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        className={`h-full w-full ${fit === 'cover' ? 'object-cover' : 'object-contain'} ${className}`}
      />
    )
  }
  return (
    <div
      className={`flex h-full w-full items-center justify-center p-[8%] text-center ${
        tone === 'blue' ? 'bg-blue text-white' : 'bg-pink text-ink'
      } ${className}`}
    >
      <span className={`font-display leading-[1.05] break-words ${textSize}`}>{item.name}</span>
    </div>
  )
}

/** 첫 두 항목을 비스듬히 잘라 붙인 표지 */
export function SplitCover({ items, className = '' }: { items: Item[]; className?: string }) {
  const withImg = items.filter((i) => mediaUrl(i.image))
  const pick = withImg.length >= 2 ? withImg.slice(0, 2) : items.slice(0, 2)
  const [a, b] = pick
  return (
    <div className={`relative overflow-hidden bg-ink ${className}`}>
      {a && (
        <div className="absolute inset-y-0 left-0 w-[56%]" style={{ clipPath: 'polygon(0 0, 100% 0, 78.6% 100%, 0 100%)' }}>
          <ItemArt item={a} tone="blue" textSize="text-xl" />
        </div>
      )}
      {b && (
        <div className="absolute inset-y-0 right-0 w-[56%]" style={{ clipPath: 'polygon(21.4% 0, 100% 0, 100% 100%, 0 100%)' }}>
          <ItemArt item={b} tone="pink" textSize="text-xl" />
        </div>
      )}
      {/* 이음매: 블루·핑크 판이 겹친 띠 */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <line x1="55.4" y1="0" x2="43.4" y2="100" stroke="#2E4FC7" strokeWidth="5" vectorEffect="non-scaling-stroke" />
        <line x1="56.6" y1="0" x2="44.6" y2="100" stroke="#FF3D9A" strokeWidth="5" vectorEffect="non-scaling-stroke" style={{ mixBlendMode: 'multiply' }} />
      </svg>
    </div>
  )
}

export function Button({
  children,
  variant = 'line',
  className = '',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'pink' | 'ink' | 'line' | 'blue' }) {
  const v = {
    pink: 'bg-pink text-ink border-ink hover:bg-[#ff5aa9]',
    blue: 'bg-blue text-white border-blue hover:bg-[#3a5bd3]',
    ink: 'bg-ink text-paper border-ink hover:bg-[#2b2546]',
    line: 'bg-transparent text-ink border-ink hover:bg-ink/5',
  }[variant]
  return (
    <button
      {...rest}
      className={`inline-flex min-h-11 items-center justify-center gap-2 border-2 px-4 py-2 text-[15px] font-bold disabled:cursor-not-allowed disabled:opacity-45 ${v} ${className}`}
    >
      {children}
    </button>
  )
}

export function Notice({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'info' }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={`border-l-4 px-3 py-2 text-sm ${tone === 'error' ? 'border-pink bg-pink/10' : 'border-blue bg-blue/8'}`}
    >
      {children}
    </p>
  )
}

export function Loading({ label = '불러오는 중' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-16 text-mute" role="status">
      <span className="halftone-ink inline-block h-5 w-5 animate-pulse motion-reduce:animate-none" aria-hidden />
      {label}
    </div>
  )
}

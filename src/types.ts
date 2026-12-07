export interface Item {
  id: number
  name: string
  image: string | null
}

export interface TournamentData {
  title: string
  description?: string
  items: Item[]
}

export interface Doc {
  sn: number
  data: TournamentData
  ownerSn: number
  ownerNickname: string
  mine: boolean
  counters: Record<string, number>
  createdAt: string
  updatedAt: string
}

export interface PageResult {
  items: Doc[]
  page: number
  size: number
  hasNext: boolean
}

export interface Me {
  id: number
  nickname: string
  profileImageUrl: string | null
  role: string
}

export const LIMITS = {
  title: 60,
  description: 200,
  itemName: 40,
  minItems: 4,
  maxItems: 64,
} as const

export const ROUNDS = [4, 8, 16, 32, 64] as const

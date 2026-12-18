export type Lang = 'zh-CN' | 'en'

export type MoodId =
  | 'happy'
  | 'excited'
  | 'calm'
  | 'grateful'
  | 'neutral'
  | 'tired'
  | 'anxious'
  | 'sad'
  | 'frustrated'

export const MOOD_IDS: MoodId[] = [
  'happy', 'excited', 'calm', 'grateful', 'neutral',
  'tired', 'anxious', 'sad', 'frustrated',
]

export const MOOD_TONE: Record<MoodId, string> = {
  happy: 'yellow',
  excited: 'orange',
  calm: 'teal',
  grateful: 'rose',
  neutral: 'blue',
  tired: 'lavender',
  anxious: 'peach',
  sad: 'sky',
  frustrated: 'blush',
}

export type MediaType = 'photo' | 'video' | 'audio' | 'handwriting'

export interface MediaItem {
  id: string
  type: MediaType
  /** Bundled package path (/assets/...) or persistent local wxfile path. */
  path: string
  storage: 'bundled' | 'local'
  thumbPath?: string
  durationMs?: number
  width?: number
  height?: number
  size?: number
  transcript?: string
  createdAt: number
}

export interface JournalEntry {
  id: string
  title: string
  body: string
  /** Local calendar date of the diary page, YYYY-MM-DD. */
  date: string
  createdAt: number
  updatedAt: number
  moodId?: MoodId
  moodIntensity?: number
  location?: string
  tags: string[]
  favorite: boolean
  media: MediaItem[]
  deletedAt?: number
}

export interface MoodRecord {
  id: string
  moodId: MoodId
  intensity: number
  source: 'manual'
  /** Local calendar date, YYYY-MM-DD. */
  date: string
  recordedAt: number
  entryId?: string
}

export interface UserProfile {
  id: string
  name: string
  createdAt: number
}

export interface AppSettings {
  language: Lang | null
  notifications: boolean
  seeded: boolean
  version: number
}

export interface JournalDraft {
  title: string
  body: string
  date: string
  time: string
  moodId?: MoodId
  moodIntensity?: number
  location?: string
  tags: string[]
  favorite: boolean
  media: MediaItem[]
  updatedAt: number
}

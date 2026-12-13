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

export interface AIAnalysis {
  status: 'completed'
  language: Lang
  summary: string
  refinedText: string
  suggestedMood?: MoodId
  topics: string[]
  keyEvents: string[]
  reflectionQuestions: string[]
  suggestion: string
  createdAt: number
  /** entry.updatedAt at the moment analysis was generated */
  entryUpdatedAt: number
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
  ai?: AIAnalysis
  deletedAt?: number
}

export interface MoodRecord {
  id: string
  moodId: MoodId
  intensity: number
  source: 'manual' | 'ai'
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

export type AILanguagePreference = 'auto' | Lang

export interface AppSettings {
  language: Lang | null
  notifications: boolean
  aiLanguage: AILanguagePreference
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

export interface ChatMessage {
  id: string
  role: 'user' | 'companion'
  text: string
  createdAt: number
}

export interface SearchFilters {
  query: string
  mood?: MoodId
  favoriteOnly?: boolean
  mediaTypes?: MediaType[]
  from?: string
  to?: string
}

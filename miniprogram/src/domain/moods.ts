import type { Lang, MoodId } from '../models/types'
import { MOOD_IDS, MOOD_TONE } from '../models/types'
import { DICTS } from '../i18n/locales/index'
import type { MoodRecord } from '../models/types'
import { dateKey } from '../utils/date'

export interface MoodOption {
  id: MoodId
  label: string
  icon: string
  tone: string
}

export function moodOptions(lang: Lang): MoodOption[] {
  return MOOD_IDS.map((id) => ({
    id,
    label: DICTS[lang].moods[id],
    icon: `/assets/moods/${id}.png`,
    tone: MOOD_TONE[id],
  }))
}

export function moodLabel(id: MoodId | undefined, lang: Lang): string {
  return id ? DICTS[lang].moods[id] : ''
}

export function moodIcon(id: MoodId): string {
  return `/assets/moods/${id}.png`
}

export function moodTone(id: MoodId | undefined): string {
  return id ? MOOD_TONE[id] : 'blue'
}

export function recordForEntry(entryId: string, moodId: MoodId, intensity: number, date: string, ts: number): MoodRecord {
  return {
    id: `mood-${entryId}`,
    moodId,
    intensity,
    source: 'manual',
    date,
    recordedAt: ts,
    entryId,
  }
}

export function todayCheckIns(records: MoodRecord[]): MoodRecord[] {
  const today = dateKey()
  return records.filter((r) => r.date === today && !r.entryId).sort((a, b) => b.recordedAt - a.recordedAt)
}

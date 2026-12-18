import type { Lang, MoodId } from '../models/types'
import { MOOD_IDS, MOOD_TONE } from '../models/types'
import { DICTS } from '../i18n/locales/index'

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

export function moodTone(id: MoodId | undefined): string {
  return id ? MOOD_TONE[id] : 'blue'
}

import type { JournalEntry, Lang, MoodId } from '../models/types'
import { DICTS } from '../i18n/locales/index'
import { fill } from '../i18n/translate'
import { dateKeyFromTimestamp, durationLabel, mediumDateLabel, timeLabel } from '../utils/date'
import { moodLabel, moodTone } from './moods'

export interface EntryThumb {
  id: string
  path: string
  type: string
}

export interface EntryCardVM {
  id: string
  title: string
  preview: string
  stamp: string
  mood?: { id: MoodId; label: string; tone: string; icon: string }
  moodTone: string
  palette: number
  favorite: boolean
  hasAI: boolean
  aiOutdated: boolean
  thumbs: EntryThumb[]
  extra: number
  counts: { video: number; audio: number; handwriting: number }
  audioDuration: string
  tags: string[]
  deletedLabel: string
}

function cardPalette(id: string): number {
  let hash = 0
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0
  return hash % 6
}

export function entryCardVM(
  entry: JournalEntry,
  lang: Lang,
  options: { showDate?: boolean } = {},
): EntryCardVM {
  const dict = DICTS[lang]
  const visual = entry.media.filter((m) => m.type === 'photo' || m.type === 'handwriting')
  const thumbs = visual.slice(0, 3).map((m) => ({ id: m.id, path: m.path, type: m.type }))
  const audio = entry.media.find((m) => m.type === 'audio')
  const stamp = options.showDate
    ? `${mediumDateLabel(entry.date, lang)} · ${timeLabel(entry.createdAt, lang)}`
    : timeLabel(entry.createdAt, lang)
  return {
    id: entry.id,
    title: entry.title || dict.common.untitled,
    preview: entry.body.replace(/\s+/g, ' ').trim().slice(0, 140),
    stamp,
    mood: entry.moodId
      ? {
          id: entry.moodId,
          label: moodLabel(entry.moodId, lang),
          tone: moodTone(entry.moodId),
          icon: `/assets/moods/${entry.moodId}.png`,
        }
      : undefined,
    moodTone: moodTone(entry.moodId),
    palette: cardPalette(entry.id),
    favorite: entry.favorite,
    hasAI: !!entry.ai,
    aiOutdated: !!entry.ai && entry.ai.entryUpdatedAt !== entry.updatedAt,
    thumbs,
    extra: Math.max(0, visual.length - thumbs.length),
    counts: {
      video: entry.media.filter((m) => m.type === 'video').length,
      audio: entry.media.filter((m) => m.type === 'audio').length,
      handwriting: entry.media.filter((m) => m.type === 'handwriting').length,
    },
    audioDuration: audio ? durationLabel(audio.durationMs || 0) : '',
    tags: entry.tags.slice(0, 3),
    deletedLabel: entry.deletedAt
      ? fill(dict.recycle.deletedAt, {
          date: mediumDateLabel(dateKeyFromTimestamp(entry.deletedAt), lang),
        })
      : '',
  }
}

import type { JournalEntry, MoodId, MoodRecord } from '../models/types'
import { addDays, dateKey, startOfWeek } from '../utils/date'

export function activeEntries(entries: JournalEntry[]): JournalEntry[] {
  return entries.filter((e) => !e.deletedAt)
}

export function entriesOn(entries: JournalEntry[], key: string): JournalEntry[] {
  return activeEntries(entries)
    .filter((e) => e.date === key)
    .sort((a, b) => b.createdAt - a.createdAt)
}

export function datesWithEntries(entries: JournalEntry[]): string[] {
  const set = new Set<string>()
  activeEntries(entries).forEach((e) => set.add(e.date))
  return Array.from(set)
}

export function countMedia(entries: JournalEntry[], types?: string[]): number {
  return activeEntries(entries).reduce((sum, entry) => {
    return sum + entry.media.filter((m) => !types || types.includes(m.type)).length
  }, 0)
}

export function moodDistribution(records: MoodRecord[], fromKey?: string, toKey?: string): Record<string, number> {
  const result: Record<string, number> = {}
  records.forEach((r) => {
    if (fromKey && r.date < fromKey) return
    if (toKey && r.date > toKey) return
    result[r.moodId] = (result[r.moodId] || 0) + 1
  })
  return result
}

export function dominantMood(records: MoodRecord[], fromKey?: string, toKey?: string): MoodId | undefined {
  const dist = moodDistribution(records, fromKey, toKey)
  const ids = Object.keys(dist) as MoodId[]
  if (!ids.length) return undefined
  ids.sort((a, b) => dist[b] - dist[a])
  return ids[0]
}

export function weeklySummary(entries: JournalEntry[], selectedKey: string) {
  const start = startOfWeek(selectedKey)
  const end = addDays(start, 6)
  const active = activeEntries(entries).filter((e) => e.date >= start && e.date <= end)
  return {
    start,
    end,
    entries: active,
    entryCount: active.length,
    photos: countMedia(active, ['photo', 'handwriting']),
    favorites: active.filter((e) => e.favorite).length,
  }
}

export function searchEntries(entries: JournalEntry[], filters: {
  query?: string
  mood?: MoodId
  favoriteOnly?: boolean
  mediaTypes?: string[]
  from?: string
  to?: string
}): JournalEntry[] {
  const query = String(filters.query || '').trim().toLowerCase()
  return activeEntries(entries)
    .filter((entry) => {
      if (filters.from && entry.date < filters.from) return false
      if (filters.to && entry.date > filters.to) return false
      if (filters.mood && entry.moodId !== filters.mood) return false
      if (filters.favoriteOnly && !entry.favorite) return false
      if (filters.mediaTypes && filters.mediaTypes.length) {
        if (!entry.media.some((m) => filters.mediaTypes!.includes(m.type))) return false
      }
      if (query) {
        const haystack = `${entry.title} ${entry.body} ${entry.tags.join(' ')} ${entry.date}`.toLowerCase()
        if (!haystack.includes(query)) return false
      }
      return true
    })
    .sort((a, b) => b.createdAt - a.createdAt)
}

export function todaySummary(entries: JournalEntry[], selectedKey: string) {
  const key = selectedKey || dateKey()
  const dayEntries = entriesOn(entries, key)
  const week = weeklySummary(entries, key)
  return {
    entries: dayEntries.length,
    photos: dayEntries.reduce((sum, e) => sum + e.media.filter((m) => m.type === 'photo' || m.type === 'handwriting').length, 0),
    week: week.entryCount,
  }
}

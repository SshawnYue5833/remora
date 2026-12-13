import type { JournalEntry, MoodId, MoodRecord } from '../models/types'
import { addDays, dateKey, startOfWeek, weekKeys } from '../utils/date'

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

export interface DayCount {
  key: string
  count: number
}

export function countByDay(entries: JournalEntry[], fromKey: string, days: number): DayCount[] {
  const active = activeEntries(entries)
  return Array.from({ length: days }, (_, i) => {
    const key = addDays(fromKey, i)
    return { key, count: active.filter((e) => e.date === key).length }
  })
}

export function weekCounts(entries: JournalEntry[], selectedKey: string): DayCount[] {
  return weekKeys(selectedKey).map((key) => ({
    key,
    count: activeEntries(entries).filter((e) => e.date === key).length,
  }))
}

export function countMedia(entries: JournalEntry[], types?: string[]): number {
  return activeEntries(entries).reduce((sum, entry) => {
    return sum + entry.media.filter((m) => !types || types.includes(m.type)).length
  }, 0)
}

export function countEntriesInRange(entries: JournalEntry[], fromKey: string, toKey: string): number {
  return activeEntries(entries).filter((e) => e.date >= fromKey && e.date <= toKey).length
}

export function topTags(entries: JournalEntry[], limit = 6): { tag: string; count: number }[] {
  const counts: Record<string, number> = {}
  activeEntries(entries).forEach((entry) => {
    entry.tags.forEach((tag) => {
      const clean = String(tag || '').trim()
      if (!clean) return
      counts[clean] = (counts[clean] || 0) + 1
    })
  })
  return Object.keys(counts)
    .map((tag) => ({ tag, count: counts[tag] }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, limit)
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

export function averageIntensity(records: MoodRecord[]): number {
  if (!records.length) return 0
  const total = records.reduce((sum, r) => sum + (r.intensity || 3), 0)
  return Math.round((total / records.length) * 10) / 10
}

export function monthlyStats(entries: JournalEntry[], records: MoodRecord[], selectedKey: string) {
  const monthPrefix = selectedKey.slice(0, 7)
  const active = activeEntries(entries).filter((e) => e.date.slice(0, 7) === monthPrefix)
  const days = new Set(active.map((e) => e.date))
  const monthRecords = records.filter((r) => r.date.slice(0, 7) === monthPrefix)
  return {
    entries: active,
    entryCount: active.length,
    daysWritten: days.size,
    photos: countMedia(active, ['photo', 'handwriting']),
    videos: countMedia(active, ['video']),
    favorites: active.filter((e) => e.favorite).length,
    mood: dominantMood(monthRecords),
    moodCounts: moodDistribution(monthRecords),
  }
}

export function onThisDay(entries: JournalEntry[], selectedKey: string): JournalEntry[] {
  const monthDay = selectedKey.slice(5)
  const year = Number(selectedKey.slice(0, 4))
  return activeEntries(entries)
    .filter((e) => e.date.slice(5) === monthDay && Number(e.date.slice(0, 4)) < year)
    .sort((a, b) => b.date.localeCompare(a.date))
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

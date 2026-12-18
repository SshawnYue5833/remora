import type { JournalEntry, MoodRecord } from '../models/types'
import { KEYS } from './keys'
import { readValue, writeValue } from './storage'

export interface MoodRepository {
  list(): MoodRecord[]
  removeForEntry(entryId: string): void
  upsertEntryMood(entry: JournalEntry): void
}

class LocalMoodRepository implements MoodRepository {
  private read(): MoodRecord[] {
    return readValue<MoodRecord[]>(KEYS.moods, [])
  }

  private write(records: MoodRecord[]): void {
    writeValue(KEYS.moods, records)
  }

  list(): MoodRecord[] {
    return this.read().slice().sort((a, b) => b.recordedAt - a.recordedAt)
  }

  removeForEntry(entryId: string): void {
    this.write(this.read().filter((r) => r.entryId !== entryId))
  }

  upsertEntryMood(entry: JournalEntry): void {
    const records = this.read().filter((r) => r.entryId !== entry.id)
    if (entry.moodId) {
      records.push({
        id: `mood-${entry.id}`,
        moodId: entry.moodId,
        intensity: Math.max(1, Math.min(5, entry.moodIntensity || 3)),
        source: 'manual',
        date: entry.date,
        recordedAt: entry.createdAt,
        entryId: entry.id,
      })
    }
    this.write(records)
  }
}

export const moodRepo: MoodRepository = new LocalMoodRepository()

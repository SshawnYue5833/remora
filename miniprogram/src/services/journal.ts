import type { AIAnalysis, JournalEntry } from '../models/types'
import { newId } from '../utils/id'
import { isExpiredDelete } from '../utils/date'
import { KEYS, RECYCLE_RETENTION_DAYS } from './keys'
import { readValue, writeValue } from './storage'
import { moodRepo } from './moods'

export interface JournalRepository {
  listAll(): JournalEntry[]
  listActive(): JournalEntry[]
  listDeleted(): JournalEntry[]
  get(id: string): JournalEntry | null
  save(entry: JournalEntry): JournalEntry
  create(patch: Partial<JournalEntry>): JournalEntry
  update(id: string, patch: Partial<JournalEntry>): JournalEntry | null
  softDelete(id: string): void
  restore(id: string): JournalEntry | null
  purge(id: string): JournalEntry | null
  purgeExpired(retentionDays?: number): JournalEntry[]
  datesWithEntries(): string[]
  saveAnalysis(id: string, analysis: AIAnalysis): JournalEntry | null
}

class LocalJournalRepository implements JournalRepository {
  private read(): JournalEntry[] {
    return readValue<JournalEntry[]>(KEYS.entries, [])
  }

  private write(entries: JournalEntry[]): void {
    writeValue(KEYS.entries, entries)
  }

  listAll(): JournalEntry[] {
    return this.read().slice().sort((a, b) => b.createdAt - a.createdAt)
  }

  listActive(): JournalEntry[] {
    return this.listAll().filter((e) => !e.deletedAt)
  }

  listDeleted(): JournalEntry[] {
    return this.read()
      .filter((e) => e.deletedAt)
      .sort((a, b) => (b.deletedAt || 0) - (a.deletedAt || 0))
  }

  get(id: string): JournalEntry | null {
    return this.read().find((e) => e.id === id) || null
  }

  save(entry: JournalEntry): JournalEntry {
    const entries = this.read()
    const index = entries.findIndex((e) => e.id === entry.id)
    if (index >= 0) entries[index] = entry
    else entries.unshift(entry)
    this.write(entries)
    if (entry.deletedAt) moodRepo.removeForEntry(entry.id)
    else moodRepo.upsertEntryMood(entry)
    return entry
  }

  create(patch: Partial<JournalEntry>): JournalEntry {
    const now = Date.now()
    const entry: JournalEntry = {
      id: newId('entry'),
      title: '',
      body: '',
      date: '',
      createdAt: now,
      updatedAt: now,
      tags: [],
      favorite: false,
      media: [],
      ...patch,
    }
    return this.save(entry)
  }

  update(id: string, patch: Partial<JournalEntry>): JournalEntry | null {
    const entry = this.get(id)
    if (!entry) return null
    return this.save({ ...entry, ...patch })
  }

  softDelete(id: string): void {
    const entry = this.get(id)
    if (!entry) return
    entry.deletedAt = Date.now()
    this.save(entry)
  }

  restore(id: string): JournalEntry | null {
    const entry = this.get(id)
    if (!entry) return null
    entry.deletedAt = undefined
    entry.updatedAt = Date.now()
    this.save(entry)
    return entry
  }

  purge(id: string): JournalEntry | null {
    const entries = this.read()
    const entry = entries.find((e) => e.id === id) || null
    if (!entry) return null
    this.write(entries.filter((e) => e.id !== id))
    moodRepo.removeForEntry(id)
    return entry
  }

  purgeExpired(retentionDays = RECYCLE_RETENTION_DAYS): JournalEntry[] {
    const entries = this.read()
    const expired = entries.filter((e) => e.deletedAt && isExpiredDelete(e.deletedAt, retentionDays))
    if (!expired.length) return []
    const expiredIds = expired.map((e) => e.id)
    this.write(entries.filter((e) => !expiredIds.includes(e.id)))
    expiredIds.forEach((id) => moodRepo.removeForEntry(id))
    return expired
  }

  datesWithEntries(): string[] {
    return Array.from(new Set(this.listActive().map((e) => e.date)))
  }

  saveAnalysis(id: string, analysis: AIAnalysis): JournalEntry | null {
    const entry = this.get(id)
    if (!entry) return null
    entry.ai = analysis
    // Analysis metadata is part of the page but must not bump updatedAt itself.
    const entries = this.read()
    const index = entries.findIndex((e) => e.id === id)
    if (index >= 0) {
      entries[index] = entry
      this.write(entries)
    }
    return entry
  }
}

export const journalRepo: JournalRepository = new LocalJournalRepository()

import type { JournalEntry, Lang } from '../models/types'
import { DICTS } from '../i18n/locales/index'
import { dateKey, fullDateLabel, timeLabel } from '../utils/date'
import { moodLabel } from '../domain/moods'

export interface ExportService {
  buildText(entries: JournalEntry[], language: Lang): string
}

class LocalExportService implements ExportService {
  buildText(entries: JournalEntry[], language: Lang): string {
    const dict = DICTS[language]
    const sorted = entries
      .filter((e) => !e.deletedAt)
      .slice()
      .sort((a, b) => b.createdAt - a.createdAt)
    const lines: string[] = []
    lines.push(`Remora — ${fullDateLabel(dateKey(), language)}`)
    lines.push('==============================')
    sorted.forEach((entry) => {
      lines.push('')
      lines.push(`${fullDateLabel(entry.date, language)} · ${timeLabel(entry.createdAt, language)}`)
      if (entry.title) lines.push(entry.title)
      if (entry.body) lines.push(entry.body)
      if (entry.moodId) lines.push(`${dict.detail.mood}: ${moodLabel(entry.moodId, language)}`)
      if (entry.location) lines.push(`${dict.detail.location}: ${entry.location}`)
      if (entry.tags.length) lines.push(`${dict.detail.tags}: ${entry.tags.join(', ')}`)
      if (entry.media.length) {
        const names = entry.media.map((m) => dict.common[m.type]).join(', ')
        lines.push(`${dict.common.media}: ${names}`)
      }
      lines.push('------------------------------')
    })
    return lines.join('\n')
  }
}

export const exportService: ExportService = new LocalExportService()

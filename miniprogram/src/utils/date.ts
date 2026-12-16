import type { Lang } from '../models/types'
import { DICTS } from '../i18n/locales/index'

const pad = (n: number) => (n < 10 ? `0${n}` : String(n))

export function dateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseKey(key: string): Date {
  const [y, m, d] = String(key || '').split('-').map(Number)
  if (!y || !m || !d) return new Date()
  return new Date(y, m - 1, d)
}

export function addDays(key: string, days: number): string {
  const d = parseKey(key)
  d.setDate(d.getDate() + days)
  return dateKey(d)
}

export function startOfWeek(key: string): string {
  const d = parseKey(key)
  const offset = (d.getDay() + 6) % 7 // Monday-first
  d.setDate(d.getDate() - offset)
  return dateKey(d)
}

export function weekKeys(key: string): string[] {
  const start = startOfWeek(key)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export function startOfMonth(key: string): string {
  const d = parseKey(key)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`
}

export function isSameMonth(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7)
}

export interface MonthCell {
  key: string
  day: number
  inMonth: boolean
  isToday: boolean
}

/** Always six Monday-first rows, so the expanded calendar has a stable height. */
export function monthGrid(key: string): MonthCell[] {
  const first = parseKey(startOfMonth(key))
  const start = parseKey(startOfWeek(dateKey(first)))
  const today = dateKey()
  const targetMonth = first.getMonth()
  const cells: MonthCell[] = []
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    const cellKey = dateKey(d)
    cells.push({
      key: cellKey,
      day: d.getDate(),
      inMonth: d.getMonth() === targetMonth,
      isToday: cellKey === today,
    })
  }
  return cells
}

export function weekdayLabel(key: string, lang: Lang, full = false): string {
  const day = parseKey(key).getDay()
  return full ? DICTS[lang].weekdaysFull[day] : DICTS[lang].weekdays[day]
}

export function monthLabel(key: string, lang: Lang): string {
  const d = parseKey(key)
  if (lang === 'zh-CN') return `${d.getFullYear()}年${d.getMonth() + 1}月`
  return `${DICTS[lang].months[d.getMonth()]} ${d.getFullYear()}`
}

export function fullDateLabel(key: string, lang: Lang): string {
  const d = parseKey(key)
  if (lang === 'zh-CN') return `${d.getMonth() + 1}月${d.getDate()}日 ${weekdayLabel(key, lang, true)}`
  return `${weekdayLabel(key, lang, true)}, ${DICTS[lang].months[d.getMonth()]} ${d.getDate()}`
}

export function longDateLabel(key: string, lang: Lang): string {
  const d = parseKey(key)
  if (lang === 'zh-CN') return `${d.getMonth() + 1}月${d.getDate()}日 · ${weekdayLabel(key, lang, true)}`
  return `${DICTS[lang].months[d.getMonth()]} ${d.getDate()} · ${weekdayLabel(key, lang, true)}`
}

export function mediumDateLabel(key: string, lang: Lang): string {
  const d = parseKey(key)
  if (lang === 'zh-CN') return `${d.getMonth() + 1}月${d.getDate()}日`
  return `${DICTS[lang].months[d.getMonth()].slice(0, 3)} ${d.getDate()}`
}

export function timeLabel(ts: number, lang: Lang): string {
  const d = new Date(ts)
  if (lang === 'zh-CN') return `${pad(d.getHours())}:${pad(d.getMinutes())}`
  const hours = d.getHours()
  const suffix = hours >= 12 ? 'PM' : 'AM'
  const hour12 = hours % 12 === 0 ? 12 : hours % 12
  return `${hour12}:${pad(d.getMinutes())} ${suffix}`
}

export function timeKey(ts: number): string {
  const d = new Date(ts)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function timestampFor(key: string, time: string): number {
  const d = parseKey(key)
  const [h, m] = String(time || '00:00').split(':').map(Number)
  d.setHours(h || 0, m || 0, 0, 0)
  return d.getTime()
}

export function dateKeyFromTimestamp(ts: number): string {
  return dateKey(new Date(ts))
}

export function relativeDateLabel(key: string, lang: Lang): string {
  const today = dateKey()
  if (key === today) return DICTS[lang].common.today
  if (key === addDays(today, -1)) return DICTS[lang].common.yesterday
  return mediumDateLabel(key, lang)
}

export function greetingLabel(lang: Lang, now: Date = new Date()): string {
  const hour = now.getHours()
  if (hour < 12) return DICTS[lang].common.goodMorning
  if (hour < 18) return DICTS[lang].common.goodAfternoon
  return DICTS[lang].common.goodEvening
}

export function durationLabel(ms: number): string {
  const total = Math.max(0, Math.round((ms || 0) / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`
  return `${m}:${pad(s)}`
}

export function formatBytes(bytes: number): string {
  const value = Math.max(0, Number(bytes) || 0)
  if (value < 1024) return `${value} B`
  const units = ['KB', 'MB', 'GB']
  let size = value / 1024
  let unit = 0
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024
    unit += 1
  }
  return `${size >= 10 ? Math.round(size) : Math.round(size * 10) / 10} ${units[unit]}`
}

export function daysBetween(fromKey: string, toKey: string): number {
  const a = parseKey(fromKey).getTime()
  const b = parseKey(toKey).getTime()
  return Math.round((b - a) / 86400000)
}

export function isExpiredDelete(deletedAt: number, retentionDays: number, now = Date.now()): boolean {
  return !!deletedAt && now - deletedAt > retentionDays * 86400000
}

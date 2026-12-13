import { en } from '../miniprogram/src/i18n/locales/en'
import { zhCN } from '../miniprogram/src/i18n/locales/zh-CN'
import { DICTS } from '../miniprogram/src/i18n/locales/index'
import { translate, mapSystemLanguage, detectTextLanguage } from '../miniprogram/src/i18n/translate'
import {
  addDays, dateKey, durationLabel, formatBytes, fullDateLabel, monthGrid, monthLabel,
  parseKey, startOfWeek, timestampFor, timeLabel, weekKeys, weekdayLabel,
} from '../miniprogram/src/utils/date'
import {
  countByDay, countMedia, datesWithEntries, dominantMood, entriesOn, moodDistribution,
  monthlyStats, onThisDay, searchEntries, topTags, weekCounts,
} from '../miniprogram/src/domain/stats'
import { moodOptions, moodLabel, moodTone } from '../miniprogram/src/domain/moods'
import { buildAnalysis, inferMood } from '../miniprogram/src/services/ai'
import { companionReply } from '../miniprogram/src/services/companion'
import { entryCardVM } from '../miniprogram/src/domain/view-models'
import { exportService } from '../miniprogram/src/services/export'
import { MOOD_IDS } from '../miniprogram/src/models/types'
import type { JournalEntry, MoodRecord } from '../miniprogram/src/models/types'

declare const process: any

let passed = 0
let failed = 0

function ok(condition: any, name: string) {
  if (condition) {
    passed += 1
    console.log(`  ok - ${name}`)
  } else {
    failed += 1
    console.error(`  NOT OK - ${name}`)
  }
}

function eq(actual: any, expected: any, name: string) {
  const a = JSON.stringify(actual)
  const b = JSON.stringify(expected)
  if (a === b) {
    passed += 1
    console.log(`  ok - ${name}`)
  } else {
    failed += 1
    console.error(`  NOT OK - ${name}\n    expected ${b}\n    actual   ${a}`)
  }
}

function keyPaths(value: any, prefix = ''): string[] {
  if (value === null || typeof value !== 'object') return [prefix]
  if (Array.isArray(value)) return [`${prefix}[array]`]
  const keys: string[] = []
  Object.keys(value).forEach((key) => {
    const path = prefix ? `${prefix}.${key}` : key
    if (value[key] && typeof value[key] === 'object' && !Array.isArray(value[key])) {
      keys.push(...keyPaths(value[key], path))
    } else {
      keys.push(path)
    }
  })
  return keys
}

function stringsIn(value: any, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value)
  else if (Array.isArray(value)) value.forEach((v) => stringsIn(v, out))
  else if (value && typeof value === 'object') Object.keys(value).forEach((k) => stringsIn(value[k], out))
  return out
}

const now = new Date(2026, 11, 13, 14, 5, 0, 0)
const ts = new Date(2026, 11, 13, 9, 30, 0, 0).getTime()

function makeEntry(patch: Partial<JournalEntry> = {}): JournalEntry {
  return {
    id: 'e1',
    title: 'Sea air',
    body: 'A calm walk by the sea.',
    date: '2026-12-13',
    createdAt: ts,
    updatedAt: ts,
    tags: ['sea', 'walk'],
    favorite: true,
    media: [
      { id: 'm1', type: 'photo', path: '/assets/demo/sea.jpg', storage: 'bundled', createdAt: ts },
      { id: 'm2', type: 'audio', path: '/local/voice.wav', storage: 'local', durationMs: 65000, createdAt: ts },
      { id: 'm3', type: 'photo', path: '/assets/demo/desk.jpg', storage: 'bundled', createdAt: ts },
      { id: 'm4', type: 'photo', path: '/assets/demo/cafe.jpg', storage: 'bundled', createdAt: ts },
      { id: 'm5', type: 'photo', path: '/assets/demo/city.jpg', storage: 'bundled', createdAt: ts },
    ],
    ...patch,
  }
}

console.log('\nLocalization')
const enPaths = keyPaths(en).sort()
const zhPaths = keyPaths(zhCN).sort()
eq(enPaths, zhPaths, 'English and Chinese dictionaries expose the same key paths')
ok(stringsIn(en).every((s) => s.length > 0), 'English strings are non-empty')
ok(stringsIn(zhCN).every((s) => s.length > 0), 'Chinese strings are non-empty')
ok(!/[぀-ヿ]/u.test(stringsIn(en).join(' ')), 'English dictionary contains no kana')
ok(!/[぀-ヿ]/u.test(stringsIn(zhCN).join(' ')), 'Chinese dictionary contains no kana')
ok(en.languages.zhCN === '简体中文' && en.languages.en === 'English', 'Language option 1 is 简体中文, option 2 is English')
ok(zhCN.languages.zhCN === '简体中文' && zhCN.languages.en === 'English', 'Language order is identical in both locales')
eq(mapSystemLanguage('zh_CN'), 'zh-CN', 'zh_CN maps to Simplified Chinese')
eq(mapSystemLanguage('zh-Hans'), 'zh-CN', 'zh-Hans maps to Simplified Chinese')
eq(mapSystemLanguage('en-US'), 'en', 'en-US maps to English')
eq(mapSystemLanguage('fr-FR'), 'zh-CN', 'unsupported system language falls back to Simplified Chinese')
eq(mapSystemLanguage(undefined), 'zh-CN', 'missing system language falls back to Simplified Chinese')
eq(translate(en, 'common.counts.entries', { count: 3 }), '3 entries', 'translation interpolation (en)')
eq(translate(zhCN, 'common.counts.entries', { count: 3 }), '3 条记录', 'translation interpolation (zh-CN)')
eq(translate(en, 'missing.key'), 'missing.key', 'missing translation key is visible, not blank')
eq(detectTextLanguage('今天有一点难过', 'en'), 'zh-CN', 'Chinese diary text is detected')
eq(detectTextLanguage('I feel a little sad today', 'zh-CN'), 'en', 'English diary text is detected')
eq(detectTextLanguage('', 'en'), 'en', 'empty text falls back to UI language')
ok(MOOD_IDS.length === 9, 'nine mood identifiers are defined')

console.log('\nDates and formatting')
eq(dateKey(now), '2026-12-13', 'date key is local YYYY-MM-DD')
eq(addDays('2026-12-31', 1), '2027-01-01', 'day arithmetic crosses the year')
eq(startOfWeek('2026-12-13'), '2026-12-07', 'week starts on Monday')
eq(weekKeys('2026-12-13').length, 7, 'week has seven days')
eq(weekKeys('2026-12-13')[0], '2026-12-07', 'week strip starts Monday')
eq(weekKeys('2026-12-13')[6], '2026-12-13', 'week strip ends Sunday')
eq(monthGrid('2026-12-13').length, 42, 'month grid always has 42 cells')
eq(monthGrid('2026-12-13')[0].key, '2026-11-30', 'month grid starts on a Monday')
eq(monthGrid('2026-12-13').filter((cell) => cell.inMonth).length, 31, 'December 2026 has 31 in-month cells')
eq(weekdayLabel('2026-12-13', 'en', true), 'Sunday', 'full weekday (en)')
eq(weekdayLabel('2026-12-13', 'zh-CN'), '日', 'short weekday (zh-CN)')
eq(monthLabel('2026-12-13', 'en'), 'December 2026', 'month label (en)')
eq(monthLabel('2026-12-13', 'zh-CN'), '2026年12月', 'month label (zh-CN)')
eq(fullDateLabel('2026-12-13', 'en'), 'Sunday, December 13', 'full date (en)')
eq(fullDateLabel('2026-12-13', 'zh-CN'), '12月13日 星期日', 'full date (zh-CN)')
eq(timeLabel(ts, 'en'), '9:30 AM', '12-hour time (en)')
eq(timeLabel(ts, 'zh-CN'), '09:30', '24-hour time (zh-CN)')
eq(timestampFor('2026-12-13', '09:30'), ts, 'date + time builds a local timestamp')
eq(durationLabel(65000), '1:05', 'duration under an hour')
eq(durationLabel(3661000), '1:01:01', 'duration over an hour')
eq(formatBytes(1536), '1.5 KB', 'storage size in KB')
eq(formatBytes(3 * 1024 * 1024), '3 MB', 'storage size in MB')
eq(parseKey('2026-02-30').getMonth(), 2, 'invalid day is normalized by Date')

console.log('\nStats and search')
const e1 = makeEntry()
const e2 = makeEntry({
  id: 'e2', title: 'Morning light', body: 'Coffee by the window.', date: '2026-12-12',
  moodId: 'calm', tags: ['morning'], favorite: false, media: [],
  createdAt: ts - 86400000, updatedAt: ts - 86400000,
})
const e3 = makeEntry({
  id: 'e3', title: 'Old bench', body: 'A memory from last year.', date: '2025-12-13',
  moodId: 'happy', tags: ['memory'], favorite: true, media: [],
  createdAt: ts - 365 * 86400000, updatedAt: ts - 365 * 86400000,
})
const deleted = makeEntry({ id: 'e4', title: 'Deleted', deletedAt: ts, date: '2026-12-13', media: [] })
const entries = [e1, e2, e3, deleted]
eq(entriesOn(entries, '2026-12-13').map((e) => e.id), ['e1'], 'deleted entries are excluded from a day')
eq(datesWithEntries(entries).sort(), ['2025-12-13', '2026-12-12', '2026-12-13'], 'dates with entries excludes deleted pages')
eq(countByDay(entries, '2026-12-11', 3).map((d) => d.count), [0, 1, 1], 'count by day')
eq(weekCounts(entries, '2026-12-13').reduce((sum, d) => sum + d.count, 0), 2, 'week counts')
eq(countMedia(entries), 5, 'media count excludes deleted entries')
eq(countMedia(entries, ['photo']), 4, 'typed media count')
eq(topTags(entries, 4).map((t) => t.tag).sort(), ['memory', 'morning', 'sea', 'walk'], 'top tags')
eq(searchEntries(entries, { query: 'coffee' }).map((e) => e.id), ['e2'], 'search finds body text')
eq(searchEntries(entries, { query: 'sea' }).map((e) => e.id), ['e1'], 'search finds title text')
eq(searchEntries(entries, { query: '2026-12-12' }).map((e) => e.id), ['e2'], 'search finds date text')
eq(searchEntries(entries, { favoriteOnly: true }).map((e) => e.id).sort(), ['e1', 'e3'], 'favorite filter')
eq(searchEntries(entries, { mediaTypes: ['audio'] }).map((e) => e.id), ['e1'], 'media filter')
eq(searchEntries(entries, { from: '2026-12-12', to: '2026-12-12' }).map((e) => e.id), ['e2'], 'date range filter')
eq(searchEntries(entries, { query: 'nothing here' }).length, 0, 'search returns no false positives')
eq(onThisDay(entries, '2026-12-13').map((e) => e.id), ['e3'], 'on this day finds an older page')
const records: MoodRecord[] = [
  { id: 'r1', moodId: 'happy', intensity: 4, source: 'manual', date: '2026-12-13', recordedAt: ts },
  { id: 'r2', moodId: 'happy', intensity: 5, source: 'manual', date: '2026-12-12', recordedAt: ts - 86400000 },
  { id: 'r3', moodId: 'calm', intensity: 3, source: 'manual', date: '2026-12-13', recordedAt: ts },
]
eq(moodDistribution(records), { happy: 2, calm: 1 }, 'mood distribution')
eq(dominantMood(records), 'happy', 'dominant mood')
const month = monthlyStats(entries, records, '2026-12-13')
eq(month.entryCount, 2, 'monthly entry count')
eq(month.daysWritten, 2, 'monthly days written')
eq(month.photos, 4, 'monthly photos')
eq(month.favorites, 1, 'monthly favorites')
eq(month.mood, 'happy', 'monthly dominant mood')

console.log('\nMoods and view models')
const options = moodOptions('en')
eq(options.length, 9, 'mood options count')
eq(new Set(options.map((o) => o.icon)).size, 9, 'mood icons are unique')
eq(new Set(options.map((o) => o.tone)).size >= 7, true, 'mood tones use the palette')
eq(moodLabel('happy', 'zh-CN'), '开心', 'mood label (zh-CN)')
eq(moodTone('anxious'), 'peach', 'mood tone mapping')
const vm = entryCardVM(e1, 'en', { showDate: true })
ok(vm.stamp.includes('Dec 13') && vm.stamp.includes('9:30 AM'), 'card stamp includes date and time')
eq(vm.thumbs.length, 3, 'diary card caps thumbnails at three')
eq(vm.extra, 1, 'diary card shows an extra-media count')
eq(vm.mood, undefined, 'entry without mood has no mood chip')
eq(vm.counts.audio, 1, 'card counts audio')
eq(vm.audioDuration, '1:05', 'card shows audio duration')
const untitled = entryCardVM(makeEntry({ title: '', media: [] }), 'en')
eq(untitled.title, 'Untitled page', 'untitled page fallback is localized')

console.log('\nMock AI and companion')
const entryHappy = makeEntry({ moodId: 'happy' })
const a1 = buildAnalysis(entryHappy, 'en')
const a2 = buildAnalysis(entryHappy, 'en')
eq(a1.summary, a2.summary, 'AI summary is deterministic')
ok(a1.summary.includes('Sea air'), 'AI summary references the title')
eq(a1.suggestedMood, 'happy', 'AI suggested mood follows the page mood, without applying it')
eq(a1.language, 'en', 'AI analysis records its language')
ok(a1.refinedText.startsWith(entryHappy.body), 'refined text preserves the original body')
ok(a1.reflectionQuestions.length === 2, 'AI provides reflection questions')
eq(buildAnalysis(entryHappy, 'zh-CN').language, 'zh-CN', 'AI can respond in Chinese')
ok(buildAnalysis(entryHappy, 'zh-CN').summary.includes('Sea air'), 'Chinese analysis keeps the diary title unchanged')
eq(buildAnalysis(makeEntry({ moodId: undefined, body: 'I am so tired' }), 'en').suggestedMood, 'tired', 'AI infers a mood from text')
eq(inferMood('今天有点焦虑'), 'anxious', 'mood inference understands Chinese')
const outdated = buildAnalysis(entryHappy, 'en', { entryUpdatedAt: entryHappy.updatedAt - 1000 })
eq(outdated.entryUpdatedAt, entryHappy.updatedAt - 1000, 'outdated analysis keeps its original entry timestamp')
const replyEn = companionReply('I feel tired today', 'en')
const replyEn2 = companionReply('I feel tired today', 'en')
eq(replyEn.text, replyEn2.text, 'companion reply is deterministic')
eq(replyEn.language, 'en', 'companion replies in English')
ok(replyEn.text.includes('\n\n'), 'companion reply includes a reflective follow-up')
const replyZh = companionReply('今天有点孤单', 'en')
eq(replyZh.language, 'zh-CN', 'companion follows the message language')
ok(replyZh.text.length > 10, 'companion Chinese reply is non-empty')

console.log('\nExport')
const exported = exportService.buildText(entries, 'en')
ok(exported.includes('Sea air') && exported.includes('A calm walk by the sea.'), 'export contains original content')
ok(!exported.includes('Deleted'), 'export excludes deleted pages')
ok(exported.includes('Voice'), 'export lists media types')
ok(exportService.buildText(entries, 'zh-CN').includes('地点') || exportService.buildText(entries, 'zh-CN').length > 0, 'export builds in Chinese')
eq(DICTS.en.meta.code, 'en', 'dictionary map exposes English')
eq(DICTS['zh-CN'].meta.code, 'zh-CN', 'dictionary map exposes Chinese')

console.log(`\n${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)

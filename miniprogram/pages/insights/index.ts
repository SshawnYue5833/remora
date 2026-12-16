import type { JournalEntry, MoodId, MoodRecord } from '../../src/models/types'
import { authService } from '../../src/services/auth'
import { journalRepo } from '../../src/services/journal'
import { moodRepo } from '../../src/services/moods'
import { getLanguage, dict, setNavigationTitle } from '../../src/i18n/index'
import { addDays, dateKey, mediumDateLabel, monthLabel, parseKey, startOfWeek, weekKeys, weekdayLabel } from '../../src/utils/date'
import { dominantMood, moodDistribution } from '../../src/domain/stats'
import { moodLabel, moodTone } from '../../src/domain/moods'
import { hideHomeButton } from '../../src/utils/nav'

const FALLBACK: Record<string, Record<string, string>> = {
  en: {
    scopeWeek: 'Weekly',
    scopeMonth: 'Monthly',
    weeklyRhythm: 'Weekly Rhythm',
    entriesBadge: '{count} entries',
    peak: 'Peak',
    barSummary: '{dow} · {range}: {count} entries, mostly {mood}',
    barSummaryNoMood: '{dow} · {range}: {count} entries',
    moodTrend: 'Mood Notes',
    recapWeekTitle: 'This week’s little recap',
    recapTitle: 'This month’s little recap',
    noMoodPeriod: 'No moods logged in this period yet.',
  },
  'zh-CN': {
    scopeWeek: '周',
    scopeMonth: '月',
    weeklyRhythm: '每周节奏',
    entriesBadge: '{count} 条记录',
    peak: '高峰',
    barSummary: '{dow} · {range}：{count} 条记录，多是{mood}',
    barSummaryNoMood: '{dow} · {range}：{count} 条记录',
    moodTrend: '心情笔记',
    recapWeekTitle: '这周的小小回顾',
    recapTitle: '这个月的小小回顾',
    noMoodPeriod: '这段时间还没有心情记录。',
  },
}

Page({
  data: {
    tr: {} as any,
    lang: 'zh-CN',
    granularity: 'month',
    isWeek: false,
    hasEntries: false,
    monthEntries: 0,
    monthPhotos: 0,
    monthFavorites: 0,
    statBars: [] as any[],
    selectedBar: 0,
    barSummary: '',
    barPeak: false,
    barTone: 'blue',
    entriesBadge: '',
    scopeWeekLabel: '',
    scopeMonthLabel: '',
    chartTitle: '',
    moodTitle: '',
    peakLabel: '',
    noMoodText: '',
    viewMonth: '',
    monthPickerValue: '',
    headerTitle: '',
    recapTitleValue: '',
    dominant: '',
    dominantLabel: '',
    dominantTone: 'blue',
    dominantIcon: '',
    dominantPct: 0,
    moodSpread: [] as any[],
    moodChips: [] as any[],
    favorites: [] as any[],
  },

  onLoad() {
    const user = authService.currentUser()
    if (!user) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    this.setData({ lang: getLanguage(), tr: dict(), viewMonth: dateKey() })
    this.refresh()
  },

  onShow() {
    hideHomeButton()
    if (!authService.currentUser() && authService.isLoggedOut()) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    this.refresh()
  },

  refresh() {
    const lang = getLanguage()
    const tr = dict()
    const fb = FALLBACK[lang] || FALLBACK.en
    const tx = (key: string) => String((tr.insights as any)[key] || fb[key] || '')
    const today = dateKey()
    const anchor = this.data.viewMonth || today
    const isWeek = this.data.granularity === 'week'
    const entries = journalRepo.listActive()
    const records = moodRepo.list()

    const rangeLabel = (startKey: string, endKey: string) => {
      if (lang === 'zh-CN') return `${mediumDateLabel(startKey, lang as any)}–${parseKey(endKey).getDate()}日`
      return `${mediumDateLabel(startKey, lang as any)}–${parseKey(endKey).getDate()}`
    }
    let periodEntries: JournalEntry[]
    let periodRecords: MoodRecord[]
    let headerTitle: string
    let rawBars: { key: string; dow: string; range: string; count: number; tone: string; moodId?: MoodId }[]
    if (isWeek) {
      const start = startOfWeek(anchor)
      const end = addDays(start, 6)
      const days = weekKeys(anchor).map((key) => ({ key, count: 0, tone: 'orange', moodId: undefined as MoodId | undefined }))
      periodEntries = entries.filter((e) => e.date >= start && e.date <= end)
      periodRecords = records.filter((r) => r.date >= start && r.date <= end)
      periodEntries.forEach((e) => {
        const day = days.find((d) => d.key === e.date)
        if (day) day.count += 1
      })
      days.forEach((d) => {
        const mood = dominantMood(periodRecords.filter((r) => r.date === d.key))
        d.moodId = mood
        d.tone = mood ? moodTone(mood) : 'orange'
      })
      rawBars = days.map((d) => ({
        key: d.key,
        dow: weekdayLabel(d.key, lang as any),
        range: mediumDateLabel(d.key, lang as any),
        count: d.count,
        tone: d.tone,
        moodId: d.moodId,
      }))
      const sameMonth = start.slice(0, 7) === end.slice(0, 7)
      const endLabel = sameMonth
        ? lang === 'zh-CN'
          ? `${parseKey(end).getDate()}日`
          : String(parseKey(end).getDate())
        : mediumDateLabel(end, lang as any)
      headerTitle = `${mediumDateLabel(start, lang as any)} – ${endLabel}`
    } else {
      const monthPrefix = anchor.slice(0, 7)
      periodEntries = entries.filter((e) => e.date.slice(0, 7) === monthPrefix)
      periodRecords = records.filter((r) => r.date.slice(0, 7) === monthPrefix)
      const daysInMonth = new Date(Number(monthPrefix.slice(0, 4)), Number(monthPrefix.slice(5, 7)), 0).getDate()
      const weekOf = (date: string) => Math.min(3, Math.floor((Number(date.slice(8, 10)) - 1) / 7))
      const weekGroups = [0, 1, 2, 3].map((i) => ({
        key: `w${i}`,
        count: 0,
        tone: 'orange',
        moodId: undefined as MoodId | undefined,
      }))
      periodEntries.forEach((e) => {
        weekGroups[weekOf(e.date)].count += 1
      })
      weekGroups.forEach((g, i) => {
        const weekMood = dominantMood(periodRecords.filter((r) => weekOf(r.date) === i))
        g.moodId = weekMood
        g.tone = weekMood ? moodTone(weekMood) : 'orange'
      })
      rawBars = weekGroups.map((g, i) => {
        const d1 = Math.min(daysInMonth, i * 7 + 1)
        const d2 = Math.min(daysInMonth, (i + 1) * 7)
        return {
          key: g.key,
          dow: lang === 'zh-CN' ? `${i + 1}周` : `W${i + 1}`,
          range: rangeLabel(`${monthPrefix}-${d1 < 10 ? '0' : ''}${d1}`, `${monthPrefix}-${d2 < 10 ? '0' : ''}${d2}`),
          count: g.count,
          tone: g.tone,
          moodId: g.moodId,
        }
      })
      headerTitle = monthLabel(anchor, lang)
    }

    const maxBar = Math.max(1, ...rawBars.map((b) => b.count))
    let peakIdx = -1
    rawBars.forEach((b, i) => {
      if (b.count > 0 && (peakIdx === -1 || b.count > rawBars[peakIdx].count)) peakIdx = i
    })
    const statBars = rawBars.map((b, i) => {
      const moodName = b.moodId ? moodLabel(b.moodId, lang) : ''
      const tmpl = tx(b.count > 0 && moodName ? 'barSummary' : 'barSummaryNoMood')
      const summary = String(tmpl)
        .replace('{dow}', b.dow)
        .replace('{range}', b.range)
        .replace('{count}', String(b.count))
        .replace('{mood}', moodName)
      const ratio = b.count ? Math.round((b.count / maxBar) * 100) : 0
      return {
        key: b.key,
        dow: b.dow,
        count: b.count,
        height: b.count ? Math.max(28, ratio) : 0,
        tone: b.tone,
        summary,
        peak: i === peakIdx,
      }
    })
    const selectedBar = peakIdx === -1 ? 0 : peakIdx

    const dist = moodDistribution(periodRecords)
    const moodIds = Object.keys(dist) as MoodId[]
    moodIds.sort((a, b) => dist[b] - dist[a])
    const dominant = moodIds[0] || ''
    const totalMoods = moodIds.reduce((sum, id) => sum + dist[id], 0)
    const periodPhotos = periodEntries.reduce(
      (sum, e) => sum + e.media.filter((m) => m.type === 'photo' || m.type === 'handwriting').length,
      0,
    )
    const periodFavorites = periodEntries.filter((e) => e.favorite).length

    const favorites = periodEntries
      .filter((e) => e.favorite)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 6)
      .map((entry) => this.favoriteVM(entry, lang, tr))

    this.setData({
      tr,
      lang,
      isWeek,
      hasEntries: entries.length > 0,
      monthEntries: periodEntries.length,
      monthPhotos: periodPhotos,
      monthFavorites: periodFavorites,
      statBars,
      selectedBar,
      barSummary: statBars[selectedBar] ? statBars[selectedBar].summary : '',
      barPeak: statBars[selectedBar] ? statBars[selectedBar].peak : false,
      barTone: statBars[selectedBar] ? statBars[selectedBar].tone : 'blue',
      entriesBadge: tx('entriesBadge').replace('{count}', String(periodEntries.length)),
      monthPickerValue: anchor.slice(0, 7),
      headerTitle,
      recapTitleValue: tx(isWeek ? 'recapWeekTitle' : 'recapTitle'),
      scopeWeekLabel: tx('scopeWeek'),
      scopeMonthLabel: tx('scopeMonth'),
      chartTitle: tx('weeklyRhythm'),
      moodTitle: tx('moodTrend'),
      peakLabel: tx('peak'),
      noMoodText: tx('noMoodPeriod'),
      dominant,
      dominantLabel: dominant ? moodLabel(dominant, lang) : '',
      dominantTone: dominant ? moodTone(dominant) : 'blue',
      dominantIcon: dominant ? `/assets/moods/${dominant}.png` : '',
      dominantPct: dominant && totalMoods ? Math.round((dist[dominant] / totalMoods) * 100) : 0,
      moodSpread: moodIds.map((id) => ({
        id,
        count: dist[id],
        tone: moodTone(id),
      })),
      moodChips: moodIds.slice(0, 5).map((id) => ({
        id,
        label: moodLabel(id, lang),
        tone: moodTone(id),
        icon: `/assets/moods/${id}.png`,
        count: dist[id],
      })),
      favorites,
    })
    setNavigationTitle('nav.insights')
  },

  shiftMonth(delta: number) {
    const base = this.data.viewMonth || dateKey()
    const date = parseKey(base)
    if (this.data.granularity === 'week') {
      date.setDate(date.getDate() + delta * 7)
    } else {
      date.setDate(1)
      date.setMonth(date.getMonth() + delta)
    }
    this.setData({ viewMonth: dateKey(date) }, () => this.refresh())
  },

  prevMonth() {
    this.shiftMonth(-1)
  },

  nextMonth() {
    this.shiftMonth(1)
  },

  setGranularity(e: any) {
    const value = e.currentTarget.dataset.value
    if ((value !== 'month' && value !== 'week') || value === this.data.granularity) return
    this.setData({ granularity: value === 'week' ? 'week' : 'month' }, () => this.refresh())
  },

  selectBar(e: any) {
    const idx = Number(e.currentTarget.dataset.idx)
    const bar = this.data.statBars[idx]
    if (!bar || idx === this.data.selectedBar) return
    this.setData({ selectedBar: idx, barSummary: bar.summary, barPeak: !!bar.peak, barTone: bar.tone })
  },

  onMonthPick(e: any) {
    const value = e.detail && e.detail.value
    if (!value) return
    this.setData({ viewMonth: `${value}-01` }, () => this.refresh())
  },

  favoriteVM(entry: JournalEntry, lang: string, tr: any) {
    const visual = entry.media.find((m) => m.type === 'photo' || m.type === 'handwriting')
    return {
      id: entry.id,
      title: entry.title || tr.common.untitled,
      dateLabel: mediumDateLabel(entry.date, lang as any),
      thumb: visual ? visual.path : '',
    }
  },

  openEntry(e: any) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    wx.navigateTo({ url: `/pages/detail/index?id=${id}` })
  },

  writeFirst() {
    wx.navigateTo({ url: '/pages/editor/index' })
  },
})

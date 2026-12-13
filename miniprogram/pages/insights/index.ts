import type { JournalEntry, MoodId, MoodRecord } from '../../src/models/types'
import { authService } from '../../src/services/auth'
import { journalRepo } from '../../src/services/journal'
import { moodRepo } from '../../src/services/moods'
import { getLanguage, dict, setNavigationTitle } from '../../src/i18n/index'
import { dateKey, mediumDateLabel, monthLabel, parseKey, weekKeys, weekdayLabel } from '../../src/utils/date'
import { dominantMood, monthlyStats, moodDistribution, onThisDay, topTags, weeklySummary } from '../../src/domain/stats'
import { moodLabel, moodTone } from '../../src/domain/moods'
import { hideHomeButton } from '../../src/utils/nav'

Page({
  data: {
    tr: {} as any,
    lang: 'zh-CN',
    hasEntries: false,
    weekEntryCount: 0,
    monthEntries: 0,
    monthDays: 0,
    monthPhotos: 0,
    monthFavorites: 0,
    weekBars: [] as any[],
    weekEntriesLabel: '',
    monthLabelValue: '',
    dominant: '',
    dominantLabel: '',
    dominantTone: 'blue',
    dominantIcon: '',
    moodChips: [] as any[],
    topics: [] as any[],
    onThisDayList: [] as any[],
    favorites: [] as any[],
  },

  onLoad() {
    const user = authService.currentUser()
    if (!user) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    this.setData({ lang: getLanguage(), tr: dict() })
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
    const today = dateKey()
    const entries = journalRepo.listActive()
    const records = moodRepo.list()
    const week = weekKeys(today)
    const weekSummary = weeklySummary(entries, today)
    const monthStats = monthlyStats(entries, records, today)

    const maxDay = Math.max(1, ...week.map((key) => entries.filter((e) => e.date === key).length))
    const weekBars = week.map((key) => {
      const count = entries.filter((e) => e.date === key).length
      const dayMood = dominantMood(records.filter((r) => r.date === key))
      return {
        key,
        dow: weekdayLabel(key, lang),
        day: parseKey(key).getDate(),
        count,
        height: count ? Math.max(12, Math.round((count / maxDay) * 100)) : 5,
        tone: dayMood ? moodTone(dayMood) : 'orange',
        today: key === today,
      }
    })

    const monthRecords = records.filter((r) => r.date.slice(0, 7) === today.slice(0, 7))
    const dist = moodDistribution(monthRecords)
    const moodIds = Object.keys(dist) as MoodId[]
    moodIds.sort((a, b) => dist[b] - dist[a])
    const dominant = monthStats.mood || moodIds[0] || ''

    const topicsRaw = topTags(entries, 6)
    const maxTopic = topicsRaw.length ? topicsRaw[0].count : 1
    const topics = topicsRaw.map((item) => ({
      ...item,
      percent: Math.max(12, Math.round((item.count / maxTopic) * 100)),
    }))

    const onThis = onThisDay(entries, today).map((entry) => ({
      id: entry.id,
      title: entry.title || tr.common.untitled,
      dateLabel: `${entry.date.slice(0, 4)} · ${mediumDateLabel(entry.date, lang)}`,
      moodLabel: entry.moodId ? moodLabel(entry.moodId, lang) : '',
      icon: entry.moodId ? `/assets/moods/${entry.moodId}.png` : '',
    }))

    const favorites = entries
      .filter((e) => e.favorite)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 6)
      .map((entry) => this.favoriteVM(entry, lang, tr))

    this.setData({
      tr,
      lang,
      hasEntries: entries.length > 0,
      weekEntryCount: weekSummary.entryCount,
      monthEntries: monthStats.entryCount,
      monthDays: monthStats.daysWritten,
      monthPhotos: monthStats.photos,
      monthFavorites: monthStats.favorites,
      weekBars,
      weekEntriesLabel: tr.insights.weeklyEntries.replace('{count}', String(weekSummary.entryCount)),
      monthLabelValue: monthLabel(today, lang),
      dominant,
      dominantLabel: dominant ? moodLabel(dominant, lang) : '',
      dominantTone: dominant ? moodTone(dominant) : 'blue',
      dominantIcon: dominant ? `/assets/moods/${dominant}.png` : '',
      moodChips: moodIds.slice(0, 5).map((id) => ({
        id,
        label: moodLabel(id, lang),
        tone: moodTone(id),
        icon: `/assets/moods/${id}.png`,
        count: dist[id],
      })),
      topics,
      onThisDayList: onThis,
      favorites,
    })
    setNavigationTitle('nav.insights')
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

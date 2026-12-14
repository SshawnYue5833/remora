import type { MoodId, MoodRecord } from '../../src/models/types'
import { authService } from '../../src/services/auth'
import { moodRepo } from '../../src/services/moods'
import { getLanguage, dict, setNavigationTitle } from '../../src/i18n/index'
import { dateKey, mediumDateLabel, parseKey, timeLabel, weekdayLabel, weekKeys } from '../../src/utils/date'
import { dominantMood, moodDistribution } from '../../src/domain/stats'
import { moodLabel, moodTone } from '../../src/domain/moods'
import { haptic, toastKey } from '../../src/utils/ui'
import { hideHomeButton } from '../../src/utils/nav'

interface RecordVM {
  id: string
  label: string
  icon: string
  tone: string
  time: string
  dateLabel: string
  source: string
  dots: { i: number; on: boolean }[]
}

Page({
  data: {
    tr: {} as any,
    moodLabels: {} as any,
    lang: 'zh-CN',
    selectedMood: '',
    intensity: 3,
    intensityLabel: '3 / 5',
    todayRecords: [] as RecordVM[],
    weekBars: [] as any[],
    weekStats: '',
    distribution: [] as any[],
    history: [] as RecordVM[],
    prompts: [] as any[],
    breathing: false,
    breathStage: 3,
    breathSeconds: 4,
    breathCycles: 0,
    breathPhaseLabel: '',
  },

  onLoad(options: any) {
    const user = authService.currentUser()
    if (!user) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    this.setData({ lang: getLanguage(), tr: dict() })
    this.refresh()
    if (options && options.breath === '1') {
      setTimeout(() => this.startBreathing(), 160)
    }
  },

  onShow() {
    hideHomeButton()
    if (!authService.currentUser() && authService.isLoggedOut()) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    this.refresh()
  },

  onUnload() {
    this.clearBreathTimer()
  },

  onHide() {
    this.clearBreathTimer()
    if (this.data.breathing) this.setData({ breathing: false })
  },

  refresh() {
    const lang = getLanguage()
    const tr = dict()
    this.setData({ lang, tr, moodLabels: tr.moods })
    const today = dateKey()
    const records = moodRepo.list()
    const week = weekKeys(today)
    const weekStart = week[0]
    const weekEnd = week[6]
    const weekRecords = records.filter((r) => r.date >= weekStart && r.date <= weekEnd)
    const todayRecords = records.filter((r) => r.date === today)

    const max = Math.max(1, ...week.map((key) => weekRecords.filter((r) => r.date === key).length))
    const weekBars = week.map((key) => {
      const dayRecords = weekRecords.filter((r) => r.date === key)
      const mood = dominantMood(dayRecords)
      return {
        key,
        dow: weekdayLabel(key, lang),
        day: parseKey(key).getDate(),
        count: dayRecords.length,
        height: dayRecords.length ? Math.max(14, Math.round((dayRecords.length / max) * 100)) : 5,
        tone: mood ? moodTone(mood) : 'green',
        today: key === today,
      }
    })

    const dist = moodDistribution(weekRecords)
    const ids = Object.keys(dist) as MoodId[]
    ids.sort((a, b) => dist[b] - dist[a])
    const total = weekRecords.length || 1
    const distribution = ids.slice(0, 4).map((id) => ({
      id,
      label: moodLabel(id, lang),
      icon: `/assets/moods/${id}.png`,
      tone: moodTone(id),
      count: dist[id],
      percent: Math.round((dist[id] / total) * 100),
    }))

    const days = new Set(weekRecords.map((r) => r.date)).size
    const weekStats = tr.wellbeing.weekStats
      .replace('{days}', String(days))
      .replace('{count}', String(weekRecords.length))

    this.setData({
      todayRecords: todayRecords.map((r) => this.recordVM(r, tr)),
      history: records.slice(0, 12).map((r) => this.recordVM(r, tr)),
      weekBars,
      weekStats,
      distribution,
      prompts: [
        {
          key: 'morning',
          label: tr.wellbeing.morningLabel,
          prompt: tr.wellbeing.morningPrompt,
          tone: 'yellow',
          icon: '/assets/icons/sun.png',
        },
        {
          key: 'evening',
          label: tr.wellbeing.eveningLabel,
          prompt: tr.wellbeing.eveningPrompt,
          tone: 'lavender',
          icon: '/assets/icons/moon.png',
        },
        {
          key: 'gratitude',
          label: tr.wellbeing.gratitudeLabel,
          prompt: tr.wellbeing.gratitudePrompt,
          tone: 'rose',
          icon: '/assets/icons/heart.png',
        },
      ],
    })
    setNavigationTitle('nav.wellbeing')
  },

  recordVM(record: MoodRecord, tr: any): RecordVM {
    const lang = this.data.lang
    return {
      id: record.id,
      label: moodLabel(record.moodId, lang),
      icon: `/assets/moods/${record.moodId}.png`,
      tone: moodTone(record.moodId),
      time: timeLabel(record.recordedAt, lang),
      dateLabel: mediumDateLabel(record.date, lang),
      source: record.entryId ? tr.wellbeing.sourceEntry : tr.wellbeing.sourceCheckIn,
      dots: Array.from({ length: 5 }, (_, i) => ({ i, on: i < (record.intensity || 3) })),
    }
  },

  onMoodChange(e: any) {
    const id = e.detail && e.detail.id
    if (!id) return
    haptic('light')
    this.setData({ selectedMood: id })
  },

  onIntensity(e: any) {
    const value = Number(e.detail.value) || 3
    this.setData({ intensity: value, intensityLabel: `${value} / 5` })
  },

  saveCheckIn() {
    const mood = this.data.selectedMood as MoodId
    if (!mood) {
      toastKey('moods.selectHint')
      return
    }
    try {
      moodRepo.addCheckIn(mood, this.data.intensity)
      haptic('medium')
      this.setData({ selectedMood: '', intensity: 3, intensityLabel: '3 / 5' })
      this.refresh()
      toastKey('wellbeing.checkInSaved')
    } catch (e) {
      toastKey('errors.storageFailed')
    }
  },

  openPrompt(e: any) {
    const key = e.currentTarget.dataset.key
    wx.navigateTo({ url: `/pages/editor/index?prompt=${key}` })
  },

  openCompanion() {
    wx.navigateTo({ url: '/pages/companion/index' })
  },

  startBreathing() {
    const tr = this.data.tr
    this.clearBreathTimer()
    this.setData({
      breathing: true,
      breathStage: 3,
      breathSeconds: 4,
      breathCycles: 0,
      breathPhaseLabel: tr.wellbeing.hold,
    })
    setTimeout(() => {
      if (!this.data.breathing) return
      this.setData({ breathStage: 0, breathPhaseLabel: tr.wellbeing.inhale })
      this.clearBreathTimer()
      this._breathTimer = setInterval(() => this.tickBreath(), 1000)
    }, 80)
  },

  tickBreath() {
    const tr = this.data.tr
    const labels = [tr.wellbeing.inhale, tr.wellbeing.hold, tr.wellbeing.exhale, tr.wellbeing.hold]
    let seconds = this.data.breathSeconds - 1
    let stage = this.data.breathStage
    let cycles = this.data.breathCycles
    if (seconds <= 0) {
      stage += 1
      if (stage >= 4) {
        cycles += 1
        stage = 0
        if (cycles >= 4) {
          this.finishBreathing()
          return
        }
      }
      seconds = 4
    }
    this.setData({
      breathSeconds: seconds,
      breathStage: stage,
      breathCycles: cycles,
      breathPhaseLabel: labels[stage],
    })
  },

  stopBreathing() {
    this.clearBreathTimer()
    this.setData({ breathing: false })
  },

  finishBreathing() {
    this.clearBreathTimer()
    this.setData({ breathing: false })
    toastKey('wellbeing.breathingDone')
  },

  clearBreathTimer() {
    if (this._breathTimer) {
      clearInterval(this._breathTimer)
      this._breathTimer = null
    }
  },

  noop() {},
})

import { authService } from '../../src/services/auth'
import { journalRepo } from '../../src/services/journal'
import { settingsRepo } from '../../src/services/settings'
import { dict, getLanguage, setNavigationTitle, t } from '../../src/i18n/index'
import { dateKey, longDateLabel, mediumDateLabel } from '../../src/utils/date'
import { datesWithEntries, entriesOn, todaySummary, weeklySummary } from '../../src/domain/stats'
import { moodOptions } from '../../src/domain/moods'
import { entryCardVM } from '../../src/domain/view-models'
import { bus } from '../../src/utils/bus'
import { confirmDanger, toastKey } from '../../src/utils/ui'
import { hideHomeButton } from '../../src/utils/nav'

Page({
  data: {
    tr: {} as any,
    lang: 'zh-CN',
    userName: '',
    initial: 'R',
    greetingText: '',
    weekSubtitle: '',
    selectedDate: '',
    entryDates: [] as string[],
    entries: [] as any[],
    summary: { entries: 0, photos: 0, week: 0 },
    entryCountLabel: '',
    dayLabel: '',
    draft: null as any,
    sunRays: [0, 45, 90, 135, 180, 225, 270, 315],
    quickOpen: false,
    quickClosing: false,
    quickOpening: false,
    quickMoods: [] as any[],
    quickMoodId: '',
    quickMoodLabel: '',
    quickNote: '',
    quickSaving: false,
    ready: false,
    showQuiet: false,
    quietHeight: 0,
    calendarExpanded: false,
    statusBarHeight: 20,
    navBarHeight: 44,
  },

  onLoad() {
    const user = authService.ensureSession(getLanguage())
    if (!user) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    this._langHandler = () => this.refresh()
    bus.on('language', this._langHandler)
    const app = getApp()
    let statusBarHeight = 20
    let navBarHeight = 44
    try {
      const info: any = (wx as any).getWindowInfo ? (wx as any).getWindowInfo() : wx.getSystemInfoSync()
      const menu: any = (wx as any).getMenuButtonBoundingClientRect
        ? (wx as any).getMenuButtonBoundingClientRect()
        : null
      statusBarHeight = info.statusBarHeight || 20
      if (menu && menu.top) navBarHeight = (menu.top - statusBarHeight) * 2 + menu.height
    } catch (e) {
      // fall back to the defaults above
    }
    const selected = (app && app.globalData && app.globalData.selectedDate) || dateKey()
    this.setData({ selectedDate: selected, statusBarHeight, navBarHeight })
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

  onUnload() {
    if (this._langHandler) bus.off('language', this._langHandler)
    if (this._quickCloseTimer) clearTimeout(this._quickCloseTimer)
    if (this._cardTimer) clearTimeout(this._cardTimer)
    if (this._quietTimer) clearTimeout(this._quietTimer)
    if (this._quietTimer2) clearTimeout(this._quietTimer2)
  },

  refresh() {
    const lang = getLanguage()
    const app = getApp()
    if (app) app.globalData.lang = lang
    const tr = dict()
    const user = authService.currentUser() || authService.ensureSession(lang)
    if (!user) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    const selected = this.data.selectedDate || dateKey()
    const all = journalRepo.listActive()
    const summary = todaySummary(all, selected)
    const entries = entriesOn(all, selected).map((entry) => entryCardVM(entry, lang))
    const draftRaw = settingsRepo.getDraft()
    const draft = draftRaw
      ? {
          title: draftRaw.title || tr.common.untitled,
          preview: draftRaw.body.replace(/\s+/g, ' ').trim().slice(0, 80),
          dateLabel: mediumDateLabel(draftRaw.date, lang),
        }
      : null
    const today = dateKey()
    const weekCount = weeklySummary(all, today).entryCount
    const zh = lang === 'zh-CN'
    const subTmpl = weekCount === 1
      ? tr.home.weekReflectionsOne || (zh ? '本周记录了 {count} 篇' : '{count} reflection logged this week')
      : tr.home.weekReflections || (zh ? '本周记录了 {count} 篇' : '{count} reflections logged this week')
    this.setData({
      tr,
      lang,
      userName: user.name,
      initial: (user.name || 'R').slice(0, 1).toUpperCase(),
      greetingText: zh ? `${tr.home.greeting}，` : `${tr.home.greeting}, `,
      weekSubtitle: String(subTmpl).replace('{count}', String(weekCount)),
      selectedDate: selected,
      entryDates: datesWithEntries(all),
      entries,
      summary,
      entryCountLabel: summary.entries === 1
        ? tr.common.counts.oneEntry
        : t('common.counts.entries', { count: summary.entries }),
      dayLabel: longDateLabel(selected, lang),
      draft,
      quickMoods: moodOptions(lang),
      ready: true,
    }, () => this.scheduleQuietMeasure())
    if (app) app.globalData.selectedDate = selected
    setNavigationTitle('nav.diary')
  },

  scheduleQuietMeasure() {
    if (this._quietTimer) clearTimeout(this._quietTimer)
    if (this._quietTimer2) clearTimeout(this._quietTimer2)
    this._quietTimer = setTimeout(() => {
      this._quietTimer = null
      this.measureQuietSpace()
    }, 60)
    this._quietTimer2 = setTimeout(() => {
      this._quietTimer2 = null
      this.measureQuietSpace()
    }, 320)
  },

  onReady() {
    this.scheduleQuietMeasure()
  },

  measureQuietSpace() {
    let info: any = {}
    try {
      info = (wx as any).getWindowInfo ? (wx as any).getWindowInfo() : wx.getSystemInfoSync()
    } catch (e) {
      info = {}
    }
    const winH = info.windowHeight || 667
    const winW = info.windowWidth || 375
    const rpx = winW / 750
    const safeBottom = info.safeArea && info.screenHeight
      ? Math.max(0, info.screenHeight - info.safeArea.bottom)
      : 0
    const reserve = 160 * rpx + safeBottom
    const threshold = 230 * rpx
    const query = wx.createSelectorQuery()
    query.select('#contentEnd').boundingClientRect()
    query.selectViewport().scrollOffset()
    query.exec((res: any) => {
      const rect = res && res[0]
      if (!rect) {
        if (this.data.showQuiet) this.setData({ showQuiet: false, quietHeight: 0 })
        return
      }
      const scrollTop = (res[1] && res[1].scrollTop) || 0
      const contentBottom = rect.bottom + scrollTop
      const available = Math.floor(winH - contentBottom - reserve)
      if (available >= threshold) {
        if (!this.data.showQuiet || Math.abs(available - this.data.quietHeight) > 4) {
          this.setData({ showQuiet: true, quietHeight: available })
        }
      } else if (this.data.showQuiet) {
        this.setData({ showQuiet: false, quietHeight: 0 })
      }
    })
  },

  onSelectDate(e: any) {
    const date = e.detail && e.detail.date
    if (!date || date === this.data.selectedDate) return
    this.setData({ selectedDate: date })
    this.refresh()
  },

  onCalendarExpand(e: any) {
    this.setData({ calendarExpanded: !!(e.detail && e.detail.expanded) }, () => this.scheduleQuietMeasure())
  },

  openEntry(e: any) {
    const id = e.detail && e.detail.id
    if (!id) return
    wx.navigateTo({ url: `/pages/detail/index?id=${id}` })
  },

  createEntry() {
    wx.navigateTo({ url: `/pages/editor/index?date=${this.data.selectedDate}` })
  },

  goInsights() {
    wx.reLaunch({
      url: '/pages/insights/index',
      fail: () => wx.redirectTo({ url: '/pages/insights/index' }),
    })
  },

  goExplore() {
    if (this._quickCloseTimer) {
      clearTimeout(this._quickCloseTimer)
      this._quickCloseTimer = null
    }
    this.setData({ quickOpen: false, quickClosing: false, quickSaving: false, quickOpening: false })
    wx.reLaunch({ url: '/pages/wellbeing/index' })
  },

  openQuickCheckin() {
    if (this.data.quickOpen) return
    if (this._quickCloseTimer) {
      clearTimeout(this._quickCloseTimer)
      this._quickCloseTimer = null
    }
    if (this._cardTimer) clearTimeout(this._cardTimer)
    this.setData({
      quickOpen: true,
      quickClosing: false,
      quickOpening: true,
      quickMoodId: '',
      quickMoodLabel: '',
      quickNote: '',
      quickSaving: false,
    })
    this._cardTimer = setTimeout(() => {
      this._cardTimer = null
      this.setData({ quickOpening: false })
    }, 600)
  },

  closeQuickCheckin() {
    if (!this.data.quickOpen || this.data.quickClosing) return
    if (this._cardTimer) {
      clearTimeout(this._cardTimer)
      this._cardTimer = null
    }
    if (this._quickCloseTimer) clearTimeout(this._quickCloseTimer)
    this.setData({ quickClosing: true, quickOpening: false })
    this._quickCloseTimer = setTimeout(() => {
      this._quickCloseTimer = null
      this.setData({ quickOpen: false, quickClosing: false, quickSaving: false })
    }, 240)
  },

  noop() {},

  onPickQuickMood(e: any) {
    const id = e.currentTarget.dataset.id
    const item = (this.data.quickMoods || []).find((m: any) => m.id === id)
    if (!item) return
    this.setData({ quickMoodId: id, quickMoodLabel: item.label })
  },

  onQuickNote(e: any) {
    this.setData({ quickNote: (e.detail && e.detail.value) || '' })
  },

  submitQuickCheckin() {
    if (this.data.quickSaving || !this.data.quickMoodId) return
    const tr = this.data.tr
    const note = String(this.data.quickNote || '').trim()
    const firstLine = note.split(/\r?\n/)[0].trim()
    const title = firstLine ? firstLine.slice(0, 28) : tr.home.quickDefaultTitle
    try {
      journalRepo.create({
        title,
        body: note,
        date: this.data.selectedDate || dateKey(),
        moodId: this.data.quickMoodId,
        moodIntensity: 3,
        tags: [],
        favorite: false,
        media: [],
      })
    } catch (e) {
      toastKey('errors.storageFailed')
      return
    }
    if (this._cardTimer) {
      clearTimeout(this._cardTimer)
      this._cardTimer = null
    }
    if (this._quickCloseTimer) clearTimeout(this._quickCloseTimer)
    this.setData({ quickSaving: true, quickClosing: true, quickOpening: false })
    this._quickCloseTimer = setTimeout(() => {
      this._quickCloseTimer = null
      this.setData({ quickOpen: false, quickClosing: false, quickSaving: false })
      this.refresh()
      toastKey('home.quickSaved')
    }, 240)
  },

  continueDraft() {
    wx.navigateTo({ url: '/pages/editor/index?draft=1' })
  },

  discardDraft() {
    const tr = this.data.tr
    confirmDanger(tr.home.discardDraftTitle, tr.home.discardDraftBody, tr.home.discardDraft)
      .then((ok) => {
        if (!ok) return
        settingsRepo.clearDraft()
        this.refresh()
        toastKey('home.draftDiscarded')
      })
  },

  openSearch() {
    wx.navigateTo({ url: '/pages/search/index' })
  },

  goProfile() {
    wx.reLaunch({ url: '/pages/profile/index' })
  },

  onShareAppMessage() {
    return {
      title: this.data.tr.common.appName,
      path: '/pages/diary/index',
    }
  },

  _langHandler: null as any,
})

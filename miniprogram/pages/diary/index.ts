import { authService } from '../../src/services/auth'
import { journalRepo } from '../../src/services/journal'
import { settingsRepo } from '../../src/services/settings'
import { dict, getLanguage, setNavigationTitle, t } from '../../src/i18n/index'
import { dateKey, fullDateLabel, mediumDateLabel } from '../../src/utils/date'
import { datesWithEntries, entriesOn, todaySummary } from '../../src/domain/stats'
import { entryCardVM } from '../../src/domain/view-models'
import { greetingLabel } from '../../src/utils/date'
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
    selectedDate: '',
    entryDates: [] as string[],
    entries: [] as any[],
    summary: { entries: 0, photos: 0, week: 0 },
    entryCountLabel: '',
    dayLabel: '',
    draft: null as any,
    ready: false,
    calendarExpanded: false,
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
    const selected = (app && app.globalData && app.globalData.selectedDate) || dateKey()
    this.setData({ selectedDate: selected })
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
    const greeting = greetingLabel(lang)
    this.setData({
      tr,
      lang,
      userName: user.name,
      initial: (user.name || 'R').slice(0, 1).toUpperCase(),
      greetingText: lang === 'zh-CN' ? `${greeting}，` : `${greeting}, `,
      selectedDate: selected,
      entryDates: datesWithEntries(all),
      entries,
      summary,
      entryCountLabel: summary.entries === 1
        ? tr.common.counts.oneEntry
        : t('common.counts.entries', { count: summary.entries }),
      dayLabel: `${selected === today ? `${tr.common.today} · ` : ''}${fullDateLabel(selected, lang)}`,
      draft,
      ready: true,
    })
    if (app) app.globalData.selectedDate = selected
    setNavigationTitle('nav.diary')
  },

  onSelectDate(e: any) {
    const date = e.detail && e.detail.date
    if (!date || date === this.data.selectedDate) return
    this.setData({ selectedDate: date })
    this.refresh()
  },

  onCalendarExpand(e: any) {
    this.setData({ calendarExpanded: !!(e.detail && e.detail.expanded) })
  },

  openEntry(e: any) {
    const id = e.detail && e.detail.id
    if (!id) return
    wx.navigateTo({ url: `/pages/detail/index?id=${id}` })
  },

  createEntry() {
    wx.navigateTo({ url: `/pages/editor/index?date=${this.data.selectedDate}` })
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

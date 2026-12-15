import { authService } from '../../src/services/auth'
import { journalRepo } from '../../src/services/journal'
import { settingsRepo } from '../../src/services/settings'
import { dict, getLanguage, setNavigationTitle, t } from '../../src/i18n/index'
import { dateKey, fullDateLabel, mediumDateLabel } from '../../src/utils/date'
import { datesWithEntries, entriesOn, todaySummary } from '../../src/domain/stats'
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
    selectedDate: '',
    entryDates: [] as string[],
    entries: [] as any[],
    summary: { entries: 0, photos: 0, week: 0 },
    entryCountLabel: '',
    dayLabel: '',
    draft: null as any,
    slideGroups: [] as any[],
    sunRays: [0, 45, 90, 135, 180, 225, 270, 315],
    slideIndex: 0,
    slideAutoplay: true,
    ready: false,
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
    this.setData({
      tr,
      lang,
      userName: user.name,
      initial: (user.name || 'R').slice(0, 1).toUpperCase(),
      greetingText: lang === 'zh-CN' ? `${tr.home.greeting}，` : `${tr.home.greeting}, `,
      selectedDate: selected,
      entryDates: datesWithEntries(all),
      entries,
      summary,
      entryCountLabel: summary.entries === 1
        ? tr.common.counts.oneEntry
        : t('common.counts.entries', { count: summary.entries }),
      dayLabel: `${selected === today ? `${tr.common.today} · ` : ''}${fullDateLabel(selected, lang)}`,
      draft,
      slideGroups: [
        {
          key: 'g1',
          tiles: [
            {
              key: 'morning',
              kind: 'prompt',
              label: tr.wellbeing.morningLabel,
              text: tr.wellbeing.morningPrompt,
              cta: tr.wellbeing.write,
              tone: 'yellow',
              icon: '/assets/icons/sun.png',
            },
            {
              key: 'evening',
              kind: 'prompt',
              label: tr.wellbeing.eveningLabel,
              text: tr.wellbeing.eveningPrompt,
              cta: tr.wellbeing.write,
              tone: 'lavender',
              icon: '/assets/icons/moon.png',
            },
          ],
        },
        {
          key: 'g2',
          tiles: [
            {
              key: 'gratitude',
              kind: 'prompt',
              label: tr.wellbeing.gratitudeLabel,
              text: tr.wellbeing.gratitudePrompt,
              cta: tr.wellbeing.write,
              tone: 'rose',
              icon: '/assets/icons/heart.png',
            },
            {
              key: 'breathing',
              kind: 'breath',
              label: tr.wellbeing.breathingTitle,
              text: tr.wellbeing.breathingBody,
              cta: tr.wellbeing.startBreathing,
              tone: 'teal',
              icon: '/assets/icons/flower.png',
            },
          ],
        },
      ],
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

  goCheckin() {
    wx.reLaunch({ url: '/pages/wellbeing/index' })
  },

  onSlideTap(e: any) {
    const key = e.currentTarget.dataset.key
    if (key === 'morning' || key === 'evening' || key === 'gratitude') {
      wx.navigateTo({ url: `/pages/editor/index?prompt=${key}` })
    } else if (key === 'breathing') {
      this.goBreathing()
    }
  },

  onSlideChange(e: any) {
    const current = e.detail && typeof e.detail.current === 'number' ? e.detail.current : 0
    if (current !== this.data.slideIndex) this.setData({ slideIndex: current })
  },

  toggleAutoplay() {
    this.setData({ slideAutoplay: !this.data.slideAutoplay })
  },

  goBreathing() {
    wx.reLaunch({ url: '/pages/wellbeing/index?breath=1' })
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

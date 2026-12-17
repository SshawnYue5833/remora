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

const QUIET_FALLBACK: Record<string, any> = {
  en: {
    eyebrow: 'QUIET CORNER',
    title: 'Take a Calm Moment',
    close: 'Close',
    back: 'Back',
    breatheTitle: 'Breathe',
    breatheBadge: '4-7-8',
    breatheSubtitle: 'Expanding circle pacer with Inhale, Hold & Exhale cues.',
    breatheTip: 'Follow the circle with your breath.',
    rippleTitle: 'Ripple Zen',
    rippleBadge: 'Tap Pond',
    rippleSubtitle: 'Tap anywhere to create smooth, expanding water ripples.',
    rippleTip: 'Tap the pond and watch the ripples settle.',
    cloudTitle: 'Cloud Drift',
    cloudBadge: 'Release',
    cloudSubtitle: 'Gently tap floating worry bubbles to dissolve them away.',
    cloudTip: 'Tap a bubble to let it drift away.',
    inhale: 'Inhale',
    hold: 'Hold',
    exhale: 'Exhale',
    inhaleTip: 'Breathe in slowly through your nose.',
    holdTip: 'Keep the breath soft and still.',
    exhaleTip: 'Let it go slowly through your mouth.',
    inhalePill: 'Inhale 4',
    holdPill: 'Hold 7',
    exhalePill: 'Exhale 8',
    ripples: 'Ripples',
    rippleCount: 'Ripples · {count}',
    stillWater: 'Still water',
    released: 'Released',
    releasedCount: 'Released: {count}',
  },
  'zh-CN': {
    eyebrow: '安静角落',
    title: '给自己一刻平静',
    close: '关闭',
    back: '返回',
    breatheTitle: '呼吸',
    breatheBadge: '4-7-8',
    breatheSubtitle: '跟着圆圈的节奏吸气、屏息、呼气。',
    breatheTip: '让呼吸跟随圆圈。',
    rippleTitle: '涟漪',
    rippleBadge: '轻点池塘',
    rippleSubtitle: '轻点任意位置，荡开柔软的水波。',
    rippleTip: '轻点水面，看涟漪慢慢散开。',
    cloudTitle: '云朵漂流',
    cloudBadge: '放下',
    cloudSubtitle: '轻点漂浮的烦恼气泡，让它们慢慢散去。',
    cloudTip: '轻点气泡，让它飘走。',
    inhale: '吸气',
    hold: '屏息',
    exhale: '呼气',
    inhaleTip: '用鼻子慢慢吸气。',
    holdTip: '让呼吸保持轻柔平静。',
    exhaleTip: '用嘴巴慢慢呼出。',
    inhalePill: '吸气 4',
    holdPill: '屏息 7',
    exhalePill: '呼气 8',
    ripples: '涟漪',
    rippleCount: '涟漪 · {count}',
    stillWater: '静如止水',
    released: '已放下',
    releasedCount: '已放下：{count}',
  },
}

const CLOUD_WORDS: Record<string, string[]> = {
  en: ['Overthinking', 'To-do list', 'Rush', 'Tomorrow', 'Tension', 'Noise', 'Worry', 'Clutter'],
  'zh-CN': ['想太多', '待办', '匆忙', '明天', '紧绷', '噪音', '担忧', '杂念'],
}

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
    qcOpen: false,
    qcClosing: false,
    qcMode: 'menu',
    qtr: {} as any,
    qcPhase: 'inhale',
    qcSeconds: 4,
    qcCue: '',
    qcTip: '',
    qcRippleCount: 0,
    qcReleasedCount: 0,
    qcReleasedLabel: '',
    qcBubbles: [] as any[],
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
    if (this._qcCloseTimer) clearTimeout(this._qcCloseTimer)
    this.stopQuietLoops()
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

  quietStrings(lang: string, tr: any) {
    const src = (tr && tr.quiet) || {}
    const fb = QUIET_FALLBACK[lang] || QUIET_FALLBACK.en
    const out: any = {}
    Object.keys(fb).forEach((k) => {
      out[k] = src[k] || fb[k]
    })
    return out
  },

  openQuietCorner() {
    if (this.data.qcOpen) return
    if (this._qcCloseTimer) {
      clearTimeout(this._qcCloseTimer)
      this._qcCloseTimer = null
    }
    this.stopQuietLoops()
    const qtr = this.quietStrings(getLanguage(), dict())
    this.setData({
      qcOpen: true,
      qcClosing: false,
      qcMode: 'menu',
      qtr,
      qcPhase: 'inhale',
      qcSeconds: 4,
      qcCue: qtr.inhale,
      qcTip: qtr.inhaleTip,
      qcRippleCount: 0,
      qcReleasedCount: 0,
      qcReleasedLabel: String(qtr.releasedCount).replace('{count}', '0'),
      qcBubbles: [],
    })
  },

  closeQuietCorner() {
    if (!this.data.qcOpen || this.data.qcClosing) return
    this.stopQuietLoops()
    if (this._qcCloseTimer) clearTimeout(this._qcCloseTimer)
    this.setData({ qcClosing: true })
    this._qcCloseTimer = setTimeout(() => {
      this._qcCloseTimer = null
      this.setData({ qcOpen: false, qcClosing: false, qcMode: 'menu' })
    }, 260)
  },

  qcBackToMenu() {
    if (this.data.qcClosing) return
    this.stopQuietLoops()
    this.setData({ qcMode: 'menu' })
  },

  qcOpenGame(e: any) {
    const mode = e.currentTarget.dataset.mode
    if (mode !== 'breathe' && mode !== 'ripple' && mode !== 'cloud') return
    this.stopQuietLoops()
    this.setData({ qcMode: mode }, () => {
      if (mode === 'breathe') this.startBreathe()
      else if (mode === 'ripple') this.initRipple()
      else this.initCloud()
    })
  },

  setBreathePhase(phase: string) {
    const qtr = this.data.qtr || {}
    const secs = phase === 'inhale' ? 4 : phase === 'hold' ? 7 : 8
    this.setData({
      qcPhase: phase,
      qcSeconds: secs,
      qcCue: qtr[phase] || phase,
      qcTip: qtr[`${phase}Tip`] || '',
    })
  },

  startBreathe() {
    if (this._qcTimer) clearInterval(this._qcTimer)
    this.setBreathePhase('inhale')
    this._qcTimer = setInterval(() => {
      const secs = (this.data.qcSeconds || 0) - 1
      if (secs > 0) {
        this.setData({ qcSeconds: secs })
        return
      }
      const phase = this.data.qcPhase
      const next = phase === 'inhale' ? 'hold' : phase === 'hold' ? 'exhale' : 'inhale'
      this.setBreathePhase(next)
    }, 1000)
  },

  initRipple() {
    const query = wx.createSelectorQuery()
    query
      .select('#qcRippleCanvas')
      .fields({ node: true, size: true, rect: true })
      .exec((res: any) => {
        if (!this.data.qcOpen || this.data.qcMode !== 'ripple') return
        const info = res && res[0]
        if (!info || !info.node) return
        const canvas = info.node
        const ctx = canvas.getContext('2d')
        let dpr = 2
        try {
          const win: any = (wx as any).getWindowInfo ? (wx as any).getWindowInfo() : wx.getSystemInfoSync()
          dpr = win.pixelRatio || 2
        } catch (err) {
          dpr = 2
        }
        const w = info.width || 320
        const h = info.height || 420
        canvas.width = w * dpr
        canvas.height = h * dpr
        ctx.scale(dpr, dpr)
        this._qcCanvas = canvas
        this._qcCtx = ctx
        this._qcPondW = w
        this._qcPondH = h
        this._qcPondRect = { left: info.left || 0, top: info.top || 0 }
        this._qcRipples = []
        this._qcRafFallback = !canvas.requestAnimationFrame
        this.spawnRipple(w / 2, h / 2)
        this.loopRipple()
      })
  },

  spawnRipple(x: number, y: number) {
    if (this.data.qcMode !== 'ripple') return
    const ripples = this._qcRipples || []
    ripples.push({ x, y, born: Date.now() })
    this._qcRipples = ripples.slice(-14)
    this.setData({ qcRippleCount: (this.data.qcRippleCount || 0) + 1 })
  },

  onQcPondTap(e: any) {
    if (this.data.qcMode !== 'ripple') return
    const touch = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0])
    if (!touch) return
    const rect = this._qcPondRect || { left: 0, top: 0 }
    const clientX = touch.clientX !== undefined ? touch.clientX : touch.x
    const clientY = touch.clientY !== undefined ? touch.clientY : touch.y
    this.spawnRipple(clientX - rect.left, clientY - rect.top)
  },

  loopRipple() {
    if (!this.data.qcOpen || this.data.qcMode !== 'ripple') return
    const canvas = this._qcCanvas
    const ctx = this._qcCtx
    if (!canvas || !ctx) return
    const w = this._qcPondW || 320
    const h = this._qcPondH || 420
    const now = Date.now()
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#DCEEFF')
    grad.addColorStop(0.55, '#EAF6FF')
    grad.addColorStop(1, '#F3F8FF')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
    const life = 1900
    const ripples = (this._qcRipples || []).filter((r: any) => now - r.born < life)
    this._qcRipples = ripples
    const maxR = Math.min(w, h) * 0.42
    ripples.forEach((r: any) => {
      const t = Math.min(1, (now - r.born) / life)
      const ease = 1 - Math.pow(1 - t, 3)
      const alpha = 1 - t
      const radius = Math.max(1, maxR * ease)
      ctx.beginPath()
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(46, 164, 158, ${(alpha * 0.85).toFixed(3)})`
      ctx.lineWidth = 2.5
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(r.x, r.y, Math.max(1, radius * 0.6), 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.9).toFixed(3)})`
      ctx.lineWidth = 2
      ctx.stroke()
    })
    const next = () => this.loopRipple()
    this._qcRafId = canvas.requestAnimationFrame
      ? canvas.requestAnimationFrame(next)
      : setTimeout(next, 16)
  },

  stopRipple() {
    if (this._qcRafId !== null && this._qcRafId !== undefined) {
      if (!this._qcRafFallback && this._qcCanvas && this._qcCanvas.cancelAnimationFrame) {
        this._qcCanvas.cancelAnimationFrame(this._qcRafId)
      } else {
        clearTimeout(this._qcRafId)
      }
    }
    this._qcRafId = null
    this._qcCanvas = null
    this._qcCtx = null
    this._qcRipples = []
  },

  qcStillWater() {
    this._qcRipples = []
    this.setData({ qcRippleCount: 0 })
  },

  initCloud() {
    const lang = getLanguage()
    const words = CLOUD_WORDS[lang] || CLOUD_WORDS.en
    this._qcWords = words
    this._qcCloudTimers = []
    const lanes = [
      { left: 6, dur: 15, delay: -2 },
      { left: 36, dur: 18, delay: -8 },
      { left: 62, dur: 14, delay: -5 },
      { left: 18, dur: 20, delay: -12 },
      { left: 50, dur: 16, delay: -1 },
    ]
    const now = Date.now()
    const bubbles = lanes.map((lane, i) => ({
      id: `${now}-${i}`,
      word: words[i % words.length],
      left: lane.left,
      dur: lane.dur,
      delay: lane.delay,
      popped: false,
    }))
    this._qcWordIdx = lanes.length
    const qtr = this.data.qtr || {}
    this.setData({
      qcBubbles: bubbles,
      qcReleasedCount: 0,
      qcReleasedLabel: String(qtr.releasedCount || 'Released: {count}').replace('{count}', '0'),
    })
  },

  qcPopBubble(e: any) {
    const idx = Number(e.currentTarget.dataset.idx)
    const bubble = (this.data.qcBubbles || [])[idx]
    if (!bubble || bubble.popped) return
    const bubbles = this.data.qcBubbles.slice()
    bubbles[idx] = { ...bubble, popped: true }
    const released = (this.data.qcReleasedCount || 0) + 1
    const qtr = this.data.qtr || {}
    this.setData({
      qcBubbles: bubbles,
      qcReleasedCount: released,
      qcReleasedLabel: String(qtr.releasedCount || 'Released: {count}').replace('{count}', String(released)),
    })
    const timer = setTimeout(() => {
      if (!this.data.qcOpen || this.data.qcMode !== 'cloud') return
      const words = this._qcWords || CLOUD_WORDS.en
      const nextWord = words[(this._qcWordIdx || 0) % words.length]
      this._qcWordIdx = (this._qcWordIdx || 0) + 1
      const current = (this.data.qcBubbles || []).slice()
      const target = current[idx]
      if (target && target.popped) {
        current[idx] = { ...target, id: `${Date.now()}-${idx}`, word: nextWord, popped: false }
        this.setData({ qcBubbles: current })
      }
    }, 520)
    if (!this._qcCloudTimers) this._qcCloudTimers = []
    this._qcCloudTimers.push(timer)
  },

  stopQuietLoops() {
    if (this._qcTimer) {
      clearInterval(this._qcTimer)
      this._qcTimer = null
    }
    this.stopRipple()
    if (this._qcCloudTimers && this._qcCloudTimers.length) {
      this._qcCloudTimers.forEach((t: any) => clearTimeout(t))
    }
    this._qcCloudTimers = []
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

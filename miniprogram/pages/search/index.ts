import type { MediaType, MoodId } from '../../src/models/types'
import { authService } from '../../src/services/auth'
import { journalRepo } from '../../src/services/journal'
import { getLanguage, dict, setNavigationTitle, t } from '../../src/i18n/index'
import { searchEntries } from '../../src/domain/stats'
import { entryCardVM } from '../../src/domain/view-models'
import { moodLabel, moodOptions } from '../../src/domain/moods'

const MEDIA_DEFS: { type: MediaType; icon: string; labelKey: string }[] = [
  { type: 'photo', icon: '/assets/icons/camera.png', labelKey: 'mediaPhoto' },
  { type: 'video', icon: '/assets/icons/video.png', labelKey: 'mediaVideo' },
  { type: 'audio', icon: '/assets/icons/waveform.png', labelKey: 'mediaAudio' },
  { type: 'handwriting', icon: '/assets/icons/pen.png', labelKey: 'mediaHandwriting' },
]

Page({
  data: {
    tr: {} as any,
    lang: 'zh-CN',
    query: '',
    results: [] as any[],
    resultLabel: '',
    moodFilter: '' as MoodId | '',
    favoriteOnly: false,
    mediaTypes: [] as MediaType[],
    fromDate: '',
    toDate: '',
    moodFilters: [] as any[],
    mediaFilters: [] as any[],
    filterCount: 0,
    filterSummary: '',
    sheetOpen: false,
    draftMood: '' as MoodId | '',
    draftFavoriteOnly: false,
    draftMediaTypes: [] as MediaType[],
    draftFrom: '',
    draftTo: '',
  },

  onLoad() {
    const user = authService.currentUser()
    if (!user) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    const lang = getLanguage()
    this.setData({ lang, tr: dict() })
    this.rebuildStatic()
    this.runSearch()
  },

  onShow() {
    if (!authService.currentUser() && authService.isLoggedOut()) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    const lang = getLanguage()
    this.setData({ lang, tr: dict() })
    this.rebuildStatic()
    this.runSearch()
  },

  onUnload() {
    if (this._searchTimer) clearTimeout(this._searchTimer)
  },

  rebuildStatic() {
    const lang = getLanguage()
    const tr = dict()
    this.setData({
      lang,
      tr,
      moodFilters: moodOptions(lang),
      mediaFilters: MEDIA_DEFS.map((def) => ({
        type: def.type,
        icon: def.icon,
        label: tr.search[def.labelKey],
        on: this.data.draftMediaTypes.includes(def.type),
      })),
    })
    setNavigationTitle('search.title')
  },

  onQuery(e: any) {
    const query = e.detail.value
    this.setData({ query })
    if (this._searchTimer) clearTimeout(this._searchTimer)
    this._searchTimer = setTimeout(() => this.runSearch(), 220)
  },

  clearQuery() {
    this.setData({ query: '' })
    this.runSearch()
  },

  runSearch() {
    const lang = getLanguage()
    const tr = dict()
    const entries = journalRepo.listActive()
    const results = searchEntries(entries, {
      query: this.data.query,
      mood: this.data.moodFilter || undefined,
      favoriteOnly: this.data.favoriteOnly,
      mediaTypes: this.data.mediaTypes.length ? this.data.mediaTypes : undefined,
      from: this.data.fromDate || undefined,
      to: this.data.toDate || undefined,
    }).map((entry) => entryCardVM(entry, lang, { showDate: true }))

    let count = 0
    if (this.data.moodFilter) count += 1
    if (this.data.mediaTypes.length) count += 1
    if (this.data.favoriteOnly) count += 1
    if (this.data.fromDate || this.data.toDate) count += 1

    const parts: string[] = []
    if (this.data.moodFilter) parts.push(moodLabel(this.data.moodFilter, lang))
    if (this.data.mediaTypes.length) {
      parts.push(this.data.mediaTypes.map((type) => {
        const def = MEDIA_DEFS.find((item) => item.type === type)
        return def ? tr.search[def.labelKey] : type
      }).join(', '))
    }
    if (this.data.favoriteOnly) parts.push(tr.search.favoritesOnly)
    if (this.data.fromDate || this.data.toDate) {
      parts.push(`${this.data.fromDate || '…'} – ${this.data.toDate || '…'}`)
    }

    this.setData({
      lang,
      tr,
      results,
      resultLabel: results.length === 1
        ? tr.common.counts.oneResult
        : t('common.counts.results', { count: results.length }),
      filterCount: count,
      filterSummary: parts.join(' · '),
    })
  },

  openSheet() {
    this.setData({
      sheetOpen: true,
      draftMood: this.data.moodFilter,
      draftFavoriteOnly: this.data.favoriteOnly,
      draftMediaTypes: this.data.mediaTypes.slice(),
      draftFrom: this.data.fromDate,
      draftTo: this.data.toDate,
    })
    this.refreshDraftMedia()
  },

  closeSheet() {
    this.setData({ sheetOpen: false })
  },

  refreshDraftMedia() {
    const tr = this.data.tr
    this.setData({
      mediaFilters: MEDIA_DEFS.map((def) => ({
        type: def.type,
        icon: def.icon,
        label: tr.search[def.labelKey],
        on: this.data.draftMediaTypes.includes(def.type),
      })),
    })
  },

  pickDraftMood(e: any) {
    const id = e.currentTarget.dataset.id || ''
    this.setData({ draftMood: id })
  },

  toggleDraftMedia(e: any) {
    const type = e.currentTarget.dataset.type as MediaType
    if (!type) return
    const list = this.data.draftMediaTypes.slice()
    const index = list.indexOf(type)
    if (index >= 0) list.splice(index, 1)
    else list.push(type)
    this.setData({ draftMediaTypes: list })
    this.refreshDraftMedia()
  },

  clearDraftMedia() {
    this.setData({ draftMediaTypes: [] })
    this.refreshDraftMedia()
  },

  onDraftFavorite(e: any) {
    this.setData({ draftFavoriteOnly: !!e.detail.value })
  },

  onDraftFrom(e: any) {
    this.setData({ draftFrom: e.detail.value })
  },

  onDraftTo(e: any) {
    this.setData({ draftTo: e.detail.value })
  },

  clearDraftFrom() {
    this.setData({ draftFrom: '' })
  },

  clearDraftTo() {
    this.setData({ draftTo: '' })
  },

  resetDraft() {
    this.setData({
      draftMood: '',
      draftFavoriteOnly: false,
      draftMediaTypes: [],
      draftFrom: '',
      draftTo: '',
    })
    this.refreshDraftMedia()
  },

  resetAll() {
    this.setData({
      moodFilter: '',
      favoriteOnly: false,
      mediaTypes: [],
      fromDate: '',
      toDate: '',
    })
    this.runSearch()
  },

  applyFilters() {
    this.setData({
      sheetOpen: false,
      moodFilter: this.data.draftMood,
      favoriteOnly: this.data.draftFavoriteOnly,
      mediaTypes: this.data.draftMediaTypes.slice(),
      fromDate: this.data.draftFrom,
      toDate: this.data.draftTo,
    }, () => this.runSearch())
  },

  openEntry(e: any) {
    const id = e.detail && e.detail.id
    if (!id) return
    wx.navigateTo({ url: `/pages/detail/index?id=${id}` })
  },

  clearEmpty() {
    this.setData({
      query: '',
      moodFilter: '',
      favoriteOnly: false,
      mediaTypes: [],
      fromDate: '',
      toDate: '',
    })
    this.runSearch()
  },

  noop() {},
})

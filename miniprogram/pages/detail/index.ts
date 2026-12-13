import type { AIAnalysis, JournalEntry, MediaItem } from '../../src/models/types'
import { authService } from '../../src/services/auth'
import { journalRepo } from '../../src/services/journal'
import { mediaService } from '../../src/services/media'
import { settingsRepo } from '../../src/services/settings'
import { aiService } from '../../src/services/ai'
import { getLanguage, dict, t } from '../../src/i18n/index'
import { fullDateLabel, timeLabel, durationLabel } from '../../src/utils/date'
import { moodLabel, moodTone } from '../../src/domain/moods'
import { previewMedia } from '../../src/utils/media-ui'
import { createAudioController } from '../../src/utils/audio'
import { confirmDanger, modal, toastKey } from '../../src/utils/ui'

Page({
  data: {
    tr: {} as any,
    lang: 'zh-CN',
    entryId: '',
    entry: null as JournalEntry | null,
    ai: null as AIAnalysis | null,
    aiOutdated: false,
    aiSuggestedLabel: '',
    aiSuggestedTone: 'blue',
    aiSuggestedIcon: '',
    dateLabel: '',
    timeLabel: '',
    moodLabel: '',
    moodTone: 'blue',
    moodIcon: '',
    photoItems: [] as any[],
    videoItems: [] as any[],
    audioItems: [] as any[],
    audioPlayingId: '',
    generating: false,
    ready: false,
  },

  onLoad(options: any) {
    const user = authService.currentUser()
    if (!user) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    this.setData({ entryId: (options && options.id) || '' })
    const lang = getLanguage()
    this.setData({ lang, tr: dict() })
    if (!this.data.entryId) {
      setTimeout(() => wx.navigateBack({ delta: 1 }), 200)
      return
    }
    this.audioCtl = createAudioController(
      (id: string, playing: boolean) => this.setData({ audioPlayingId: playing ? id : '' }),
      () => toastKey('editor.audioPlayFailed'),
    )
  },

  onShow() {
    if (this.data.entryId) this.loadEntry()
  },

  onHide() {
    if (this.audioCtl) this.audioCtl.stop()
  },

  onUnload() {
    if (this.audioCtl) this.audioCtl.destroy()
  },

  loadEntry() {
    const lang = getLanguage()
    const entry = journalRepo.get(this.data.entryId)
    if (!entry || entry.deletedAt) {
      toastKey('errors.generic')
      setTimeout(() => wx.navigateBack({ delta: 1, fail: () => wx.reLaunch({ url: '/pages/diary/index' }) }), 350)
      return
    }
    const ai = entry.ai || null
    const media: any[] = (entry.media || []).map((item: MediaItem) => ({
      ...item,
      missing: !mediaService.exists(item),
      duration: durationLabel(item.durationMs || 0),
    }))
    const photos = media.filter((m) => m.type === 'photo' || m.type === 'handwriting')
    const videos = media.filter((m) => m.type === 'video')
    const audios = media.filter((m) => m.type === 'audio')
    const suggested = ai && ai.suggestedMood ? ai.suggestedMood : ''
    this.setData({
      tr: dict(),
      lang,
      entry,
      ai,
      aiOutdated: !!(ai && ai.entryUpdatedAt !== entry.updatedAt),
      aiSuggestedLabel: suggested ? moodLabel(suggested, lang) : '',
      aiSuggestedTone: suggested ? moodTone(suggested) : 'blue',
      aiSuggestedIcon: suggested ? `/assets/moods/${suggested}.png` : '',
      dateLabel: fullDateLabel(entry.date, lang),
      timeLabel: timeLabel(entry.createdAt, lang),
      moodLabel: entry.moodId ? moodLabel(entry.moodId, lang) : '',
      moodTone: moodTone(entry.moodId),
      moodIcon: entry.moodId ? `/assets/moods/${entry.moodId}.png` : '',
      photoItems: photos,
      videoItems: videos,
      audioItems: audios,
      ready: true,
    })
    wx.setNavigationBarTitle({ title: entry.title ? entry.title.slice(0, 14) : t('detail.title') })
  },

  toggleFavorite() {
    const entry = this.data.entry
    if (!entry) return
    const next = { ...entry, favorite: !entry.favorite }
    try {
      journalRepo.save(next)
      this.setData({ entry: next })
    } catch (e) {
      toastKey('errors.storageFailed')
    }
  },

  editEntry() {
    wx.navigateTo({ url: `/pages/editor/index?id=${this.data.entryId}` })
  },

  deleteEntry() {
    const tr = this.data.tr
    confirmDanger(tr.detail.deleteTitle, tr.detail.deleteBody, tr.detail.delete).then((ok) => {
      if (!ok) return
      journalRepo.softDelete(this.data.entryId)
      toastKey('detail.movedToRecycle')
      setTimeout(() => {
        wx.navigateBack({ delta: 1, fail: () => wx.reLaunch({ url: '/pages/diary/index' }) })
      }, 350)
    })
  },

  async generateAI() {
    if (this.data.generating) return
    const entry = journalRepo.get(this.data.entryId)
    if (!entry) return
    this.setData({ generating: true })
    try {
      const preference = settingsRepo.get().aiLanguage
      const analysis = await aiService.analyze(entry, {
        language: preference,
        uiLanguage: getLanguage(),
      })
      const saved = journalRepo.saveAnalysis(entry.id, analysis)
      if (!saved) throw new Error('entry missing')
      this.setData({ generating: false })
      this.loadEntry()
    } catch (e) {
      console.error('[detail] ai failed', e)
      this.setData({ generating: false })
      toastKey('detail.aiFailed')
    }
  },

  applyRefined() {
    const tr = this.data.tr
    const ai = this.data.ai
    if (!ai) return
    modal({
      title: tr.detail.aiApplyTitle,
      content: tr.detail.aiApplyBody,
      confirmText: tr.detail.aiApply,
      cancelText: tr.common.cancel,
    }).then((ok) => {
      if (!ok) return
      const entry = journalRepo.get(this.data.entryId)
      if (!entry) return
      try {
        journalRepo.save({ ...entry, body: ai.refinedText, updatedAt: Date.now() })
        toastKey('detail.aiApplied')
        this.loadEntry()
      } catch (e) {
        toastKey('errors.storageFailed')
      }
    })
  },

  previewPhoto(e: any) {
    const index = Number(e.currentTarget.dataset.index)
    const item = this.data.photoItems[index]
    if (!item || item.missing) return
    const urls = this.data.photoItems.filter((p: any) => !p.missing).map((p: any) => p.path)
    previewMedia(urls, item.path)
  },

  toggleAudio(e: any) {
    const index = Number(e.currentTarget.dataset.index)
    const item = this.data.audioItems[index]
    if (!item || item.missing || !this.audioCtl) return
    this.audioCtl.toggle(item.path, item.id)
  },

  onShareAppMessage() {
    const entry = this.data.entry
    return {
      title: entry && entry.title ? entry.title : this.data.tr.common.appName,
      path: '/pages/diary/index',
    }
  },
})

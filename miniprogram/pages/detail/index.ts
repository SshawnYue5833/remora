import type { JournalEntry, MediaItem } from '../../src/models/types'
import { authService } from '../../src/services/auth'
import { journalRepo } from '../../src/services/journal'
import { mediaService } from '../../src/services/media'
import { getLanguage, dict } from '../../src/i18n/index'
import { fullDateLabel, timeLabel, durationLabel } from '../../src/utils/date'
import { moodLabel, moodTone } from '../../src/domain/moods'
import { previewMedia } from '../../src/utils/media-ui'
import { createAudioController } from '../../src/utils/audio'
import { confirmDanger, toastKey } from '../../src/utils/ui'

Page({
  data: {
    tr: {} as any,
    lang: 'zh-CN',
    entryId: '',
    entry: null as JournalEntry | null,
    dateLabel: '',
    timeLabel: '',
    moodLabel: '',
    moodTone: 'blue',
    moodIcon: '',
    photoItems: [] as any[],
    videoItems: [] as any[],
    audioItems: [] as any[],
    audioPlayingId: '',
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
    const media: any[] = (entry.media || []).map((item: MediaItem) => ({
      ...item,
      missing: !mediaService.exists(item),
      duration: durationLabel(item.durationMs || 0),
    }))
    const photos = media.filter((m) => m.type === 'photo' || m.type === 'handwriting')
    const videos = media.filter((m) => m.type === 'video')
    const audios = media.filter((m) => m.type === 'audio')
    this.setData({
      tr: dict(),
      lang,
      entry,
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

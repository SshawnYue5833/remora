import type { AIAnalysis, JournalDraft, JournalEntry, Lang, MediaItem, MoodId } from '../../src/models/types'
import { authService } from '../../src/services/auth'
import { journalRepo } from '../../src/services/journal'
import { mediaService } from '../../src/services/media'
import { settingsRepo } from '../../src/services/settings'
import { speechService } from '../../src/services/speech'
import { getLanguage, dict, setNavigationTitle, t } from '../../src/i18n/index'
import {
  dateKey, durationLabel, mediumDateLabel, timeKey, timeLabel, timestampFor,
} from '../../src/utils/date'
import { newId } from '../../src/utils/id'
import { pickPhotos, pickVideo, previewMedia, previewVideo } from '../../src/utils/media-ui'
import { createAudioController } from '../../src/utils/audio'
import {
  confirmDanger, handleMediaError, haptic, isCancelError, permissionHelp, toast, toastKey,
} from '../../src/utils/ui'

const MAX_VIDEO_BYTES = 50 * 1024 * 1024

Page({
  data: {
    tr: {} as any,
    moodLabels: {} as any,
    lang: 'zh-CN',
    isEdit: false,
    editingId: '',
    date: '',
    dateLabel: '',
    time: '',
    timeDisplay: '',
    title: '',
    body: '',
    moodId: '',
    moodIntensity: 3,
    intensityLabel: '3 / 5',
    tags: [] as string[],
    tagInput: '',
    location: '',
    favorite: false,
    media: [] as MediaItem[],
    audioItems: [] as any[],
    audioPlayingId: '',
    recording: false,
    recordPaused: false,
    recordMs: 0,
    recordTime: '0:00',
    saving: false,
    dirty: false,
    draftState: '',
    ai: null as AIAnalysis | null,
  },

  onLoad(options: any) {
    const user = authService.currentUser()
    if (!user) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    const lang = getLanguage()
    const tr = dict()
    this.setData({ lang, tr, moodLabels: tr.moods })
    this._removedMedia = []
    this._dirtyEnabled = false
    this._unloaded = false
    this._recordCancelled = false

    this.audioCtl = createAudioController(
      (id: string, playing: boolean) => this.setData({ audioPlayingId: playing ? id : '' }),
      () => toastKey('editor.audioPlayFailed'),
    )
    this.initRecorder()

    if (options && options.id) {
      this.loadEntry(options.id, lang)
      return
    }

    const date = (options && options.date) || dateKey()
    let time = timeKey(Date.now())
    let body = ''
    if (options && options.draft === '1') {
      const draft = settingsRepo.getDraft()
      if (draft) {
        time = draft.time || time
        const media = (draft.media || []).filter((item) => mediaService.exists(item))
        this.setData({
          date: draft.date || date,
          time,
          title: draft.title || '',
          body: draft.body || '',
          moodId: draft.moodId || '',
          moodIntensity: draft.moodIntensity || 3,
          intensityLabel: `${draft.moodIntensity || 3} / 5`,
          tags: draft.tags || [],
          location: draft.location || '',
          favorite: !!draft.favorite,
          media,
        })
        this.updateAudio()
        toastKey('editor.draftRestored')
      }
    } else if (options && options.prompt) {
      if (options.prompt === 'morning') body = tr.editor.promptMorning
      else if (options.prompt === 'evening') body = tr.editor.promptEvening
      else if (options.prompt === 'gratitude') body = tr.editor.promptGratitude
      else body = tr.editor.promptBlank
    }

    const finalDate = this.data.date || date
    const finalTime = this.data.time || time
    this.setData({
      date: finalDate,
      time: finalTime,
      timeDisplay: timeLabel(timestampFor(finalDate, finalTime), lang),
      body: this.data.body || body,
      dateLabel: mediumDateLabel(finalDate, lang),
    })
    setNavigationTitle('editor.newTitle')
  },

  onUnload() {
    this._unloaded = true
    if (this._draftTimer) clearTimeout(this._draftTimer)
    if (!this.data.isEdit && this.data.dirty) {
      this.persistDraft(false)
    }
    this.disableLeaveAlert()
    if (this.audioCtl) this.audioCtl.destroy()
    this.stopTimer()
    if (this._recorder && this.data.recording) {
      try { this._recorder.stop() } catch (e) { /* ignore */ }
    }
  },

  loadEntry(id: string, lang: Lang) {
    const entry = journalRepo.get(id)
    if (!entry || entry.deletedAt) {
      toastKey('errors.generic')
      setTimeout(() => wx.navigateBack({ delta: 1 }), 400)
      return
    }
    this.setData({
      isEdit: true,
      editingId: entry.id,
      date: entry.date,
      dateLabel: mediumDateLabel(entry.date, lang),
      time: timeKey(entry.createdAt),
      timeDisplay: timeLabel(entry.createdAt, lang),
      title: entry.title,
      body: entry.body,
      moodId: entry.moodId || '',
      moodIntensity: entry.moodIntensity || 3,
      intensityLabel: `${entry.moodIntensity || 3} / 5`,
      tags: entry.tags || [],
      location: entry.location || '',
      favorite: !!entry.favorite,
      media: entry.media || [],
      ai: entry.ai || null,
    })
    this.updateAudio()
    setNavigationTitle('editor.editTitle')
  },

  _hasDraftContent(): boolean {
    return !!(this.data.title || this.data.body || this.data.media.length)
  },

  markDirty() {
    if (!this.data.dirty) this.setData({ dirty: true })
    if (this.data.isEdit) {
      if (!this._dirtyEnabled) {
        try {
          wx.enableAlertBeforeUnload({ message: this.data.tr.editor.leaveBody })
          this._dirtyEnabled = true
        } catch (e) { /* older library */ }
      }
      return
    }
    if (this._draftTimer) clearTimeout(this._draftTimer)
    this._draftTimer = setTimeout(() => this.persistDraft(true), 800)
  },

  persistDraft(updateUi: boolean) {
    if (this.data.isEdit) return
    try {
      if (!this._hasDraftContent()) {
        settingsRepo.clearDraft()
        if (updateUi) this.setData({ draftState: '' })
        return
      }
      const draft: JournalDraft = {
        title: this.data.title,
        body: this.data.body,
        date: this.data.date,
        time: this.data.time,
        moodId: (this.data.moodId || undefined) as MoodId | undefined,
        moodIntensity: this.data.moodId ? this.data.moodIntensity : undefined,
        location: this.data.location,
        tags: this.data.tags,
        favorite: this.data.favorite,
        media: this.data.media,
        updatedAt: Date.now(),
      }
      settingsRepo.saveDraft(draft)
      if (updateUi && !this._unloaded) this.setData({ draftState: this.data.tr.editor.draftSaved })
    } catch (e) {
      if (updateUi) toastKey('errors.storageFailed')
    }
  },

  disableLeaveAlert() {
    if (!this._dirtyEnabled) return
    try { wx.disableAlertBeforeUnload() } catch (e) { /* ignore */ }
    this._dirtyEnabled = false
  },

  onTitle(e: any) {
    this.setData({ title: e.detail.value })
    this.markDirty()
  },

  onBody(e: any) {
    this.setData({ body: e.detail.value })
    this.markDirty()
  },

  onLocation(e: any) {
    this.setData({ location: e.detail.value })
    this.markDirty()
  },

  onTagInput(e: any) {
    this.setData({ tagInput: e.detail.value })
  },

  addTag() {
    const value = String(this.data.tagInput || '').trim().replace(/^#/, '').slice(0, 20)
    if (!value) return
    if (!this.data.tags.includes(value)) {
      this.setData({ tags: this.data.tags.concat(value) })
      this.markDirty()
    }
    this.setData({ tagInput: '' })
  },

  removeTag(e: any) {
    const tag = e.currentTarget.dataset.tag
    this.setData({ tags: this.data.tags.filter((item) => item !== tag) })
    this.markDirty()
  },

  onMoodChange(e: any) {
    const id = e.detail && e.detail.id
    if (!id) return
    haptic('light')
    this.setData({ moodId: id, intensityLabel: `${this.data.moodIntensity} / 5` })
    this.markDirty()
  },

  clearMood() {
    this.setData({ moodId: '' })
    this.markDirty()
  },

  onIntensity(e: any) {
    const value = Number(e.detail.value) || 3
    this.setData({ moodIntensity: value, intensityLabel: `${value} / 5` })
    this.markDirty()
  },

  toggleFavorite() {
    haptic('light')
    this.setData({ favorite: !this.data.favorite })
    this.markDirty()
  },

  onDateChange(e: any) {
    const date = e.detail.value
    this.setData({
      date,
      dateLabel: mediumDateLabel(date, this.data.lang),
      timeDisplay: timeLabel(timestampFor(date, this.data.time), this.data.lang),
    })
    this.markDirty()
  },

  onTimeChange(e: any) {
    const time = e.detail.value
    this.setData({
      time,
      timeDisplay: timeLabel(timestampFor(this.data.date, time), this.data.lang),
    })
    this.markDirty()
  },

  async addPhotos() {
    let loading = false
    try {
      const files = await pickPhotos(9)
      if (!files.length) return
      wx.showLoading({ title: this.data.tr.common.processing, mask: true })
      loading = true
      const added: MediaItem[] = []
      for (const file of files) {
        try {
          const item = await mediaService.importTempFile(file.path, 'photo', {
            width: file.width,
            height: file.height,
          })
          added.push(item)
        } catch (e) {
          toastKey('editor.copyFailed')
        }
      }
      if (added.length) {
        this.setData({ media: this.data.media.concat(added) })
        this.updateAudio()
        this.markDirty()
      }
    } catch (e) {
      /* picker already reported the error */
    } finally {
      if (loading) wx.hideLoading()
    }
  },

  async addVideo() {
    let loading = false
    try {
      const files = await pickVideo()
      if (!files.length) return
      const file = files[0]
      if (file.size > MAX_VIDEO_BYTES) {
        toastKey('editor.videoTooLarge')
        return
      }
      wx.showLoading({ title: this.data.tr.common.processing, mask: true })
      loading = true
      let thumbPath: string | undefined
      if (file.thumbPath) {
        try {
          const thumb = await mediaService.copyToMedia(file.thumbPath, 'jpg')
          thumbPath = thumb.path
        } catch (e) { /* thumbnail is optional */ }
      }
      try {
        const item = await mediaService.importTempFile(file.path, 'video', {
          durationMs: file.durationMs,
          width: file.width,
          height: file.height,
          thumbPath,
        })
        this.setData({ media: this.data.media.concat([item]) })
        this.updateAudio()
        this.markDirty()
      } catch (e) {
        toastKey('editor.copyFailed')
      }
    } catch (e) {
      /* picker already reported the error */
    } finally {
      if (loading) wx.hideLoading()
    }
  },

  initRecorder() {
    if (!wx.getRecorderManager) return
    const recorder = wx.getRecorderManager()
    this._recorder = recorder
    recorder.onStart(() => {
      if (this._unloaded) return
      this.setData({ recording: true, recordPaused: false })
      this.startTimer()
    })
    recorder.onStop((res: any) => {
      this.stopTimer()
      const cancelled = this._recordCancelled
      this._recordCancelled = false
      if (this._unloaded) return
      this.setData({ recording: false, recordPaused: false })
      if (!cancelled && res && res.tempFilePath) {
        this.importAudio(res.tempFilePath, res.duration || this.data.recordMs)
      }
    })
    recorder.onPause(() => {
      if (this._unloaded) return
      this.setData({ recordPaused: true })
    })
    recorder.onResume(() => {
      if (this._unloaded) return
      this.setData({ recordPaused: false })
    })
    recorder.onError((err: any) => {
      this.stopTimer()
      if (this._unloaded) return
      this.setData({ recording: false, recordPaused: false })
      handleMediaError(err)
    })
  },

  startRecording() {
    if (this.data.recording) return
    if (!this._recorder) {
      toastKey('editor.noRecorder')
      return
    }
    this._recordCancelled = false
    this.setData({ recording: true, recordPaused: false, recordMs: 0, recordTime: '0:00' })
    try {
      this._recorder.start({
        duration: 60000,
        format: 'mp3',
        sampleRate: 16000,
        numberOfChannels: 1,
        encodeBitRate: 48000,
      })
    } catch (e) {
      this.setData({ recording: false })
      handleMediaError(e)
    }
  },

  stopRecording() {
    if (!this._recorder) return
    try { this._recorder.stop() } catch (e) { /* ignore */ }
  },

  cancelRecording() {
    this._recordCancelled = true
    this.stopTimer()
    this.setData({ recording: false, recordPaused: false })
    try { this._recorder.stop() } catch (e) { /* ignore */ }
  },

  toggleRecordPause() {
    if (!this._recorder) return
    try {
      if (this.data.recordPaused) this._recorder.resume()
      else this._recorder.pause()
    } catch (e) { /* ignore */ }
  },

  startTimer() {
    this.stopTimer()
    this._timer = setInterval(() => {
      if (this.data.recordPaused) return
      const ms = this.data.recordMs + 250
      this.setData({ recordMs: ms, recordTime: durationLabel(ms) })
    }, 250)
  },

  stopTimer() {
    if (this._timer) {
      clearInterval(this._timer)
      this._timer = null
    }
  },

  async importAudio(path: string, durationMs: number) {
    let loading = false
    try {
      wx.showLoading({ title: this.data.tr.common.processing, mask: true })
      loading = true
      const item = await mediaService.importTempFile(path, 'audio', { durationMs })
      this.setData({ media: this.data.media.concat([item]) })
      this.updateAudio()
      this.markDirty()
    } catch (e) {
      toastKey('editor.copyFailed')
    } finally {
      if (loading) wx.hideLoading()
    }
  },

  openHandwriting() {
    wx.navigateTo({
      url: '/pages/handwriting/index',
      events: {
        saved: (data: any) => {
          if (data && data.path) this.importHandwriting(data.path)
        },
      },
    })
  },

  async importHandwriting(path: string) {
    let loading = false
    try {
      wx.showLoading({ title: this.data.tr.common.processing, mask: true })
      loading = true
      const item = await mediaService.importTempFile(path, 'handwriting')
      this.setData({ media: this.data.media.concat([item]) })
      this.updateAudio()
      this.markDirty()
    } catch (e) {
      toastKey('editor.copyFailed')
    } finally {
      if (loading) wx.hideLoading()
    }
  },

  updateAudio() {
    const audioItems = this.data.media
      .map((item, index) => ({
        ...item,
        index,
        duration: durationLabel(item.durationMs || 0),
      }))
      .filter((item) => item.type === 'audio')
    this.setData({ audioItems })
  },

  previewMediaItem(e: any) {
    const index = Number(e.currentTarget.dataset.index)
    const item = this.data.media[index]
    if (!item) return
    const urls = this.data.media
      .filter((m) => m.type === 'photo' || m.type === 'handwriting')
      .map((m) => m.path)
    previewMedia(urls, item.path)
  },

  playVideoItem(e: any) {
    const index = Number(e.currentTarget.dataset.index)
    const item = this.data.media[index]
    if (item) previewVideo(item.path)
  },

  toggleAudio(e: any) {
    const index = Number(e.currentTarget.dataset.index)
    const item = this.data.media[index]
    if (!item || !this.audioCtl) return
    this.audioCtl.toggle(item.path, item.id)
  },

  async transcribeAudio(e: any) {
    const index = Number(e.currentTarget.dataset.index)
    const item = this.data.media[index]
    if (!item || item.transcript) return
    let loading = false
    try {
      wx.showLoading({ title: this.data.tr.common.processing, mask: true })
      loading = true
      const result = await speechService.transcribe(item.durationMs || 0, this.data.lang)
      const media = this.data.media.slice()
      media[index] = { ...media[index], transcript: result.text }
      const body = this.data.body ? `${this.data.body}\n\n${result.text}` : result.text
      this.setData({ media, body })
      this.updateAudio()
      this.markDirty()
      toastKey('editor.transcriptAdded')
    } catch (e) {
      toastKey('errors.generic')
    } finally {
      if (loading) wx.hideLoading()
    }
  },

  removeMedia(e: any) {
    const index = Number(e.currentTarget.dataset.index)
    const item = this.data.media[index]
    if (!item) return
    const tr = this.data.tr
    confirmDanger(tr.editor.mediaRemoveTitle, tr.editor.mediaRemoveBody, tr.common.remove)
      .then((ok) => {
        if (!ok) return
        if (this.data.audioPlayingId === item.id && this.audioCtl) this.audioCtl.stop()
        const media = this.data.media.slice()
        media.splice(index, 1)
        this._removedMedia.push(item)
        this.setData({ media })
        this.updateAudio()
        this.markDirty()
      })
  },

  saveEntry() {
    if (this.data.saving) return
    const tr = this.data.tr
    const title = String(this.data.title || '').trim()
    const body = String(this.data.body || '').trim()
    if (!title && !body && !this.data.media.length) {
      toastKey('editor.emptyWarning')
      return
    }
    this.setData({ saving: true })
    try {
      const previous = this.data.editingId ? journalRepo.get(this.data.editingId) : null
      const timestamp = timestampFor(this.data.date, this.data.time)
      const entry: JournalEntry = {
        id: this.data.editingId || newId('entry'),
        title,
        body,
        date: this.data.date,
        createdAt: timestamp,
        updatedAt: Date.now(),
        moodId: (this.data.moodId || undefined) as MoodId | undefined,
        moodIntensity: this.data.moodId ? this.data.moodIntensity : undefined,
        location: String(this.data.location || '').trim(),
        tags: Array.from(new Set(this.data.tags.map((tag) => String(tag).trim()).filter(Boolean))),
        favorite: this.data.favorite,
        media: this.data.media,
        ai: previous ? previous.ai : this.data.ai || undefined,
      }
      journalRepo.save(entry)
      ;(this._removedMedia || []).forEach((item: MediaItem) => mediaService.remove(item))
      if (this._draftTimer) {
        clearTimeout(this._draftTimer)
        this._draftTimer = null
      }
      if (!this.data.isEdit) settingsRepo.clearDraft()
      this.disableLeaveAlert()
      this.setData({ dirty: false, saving: false })
      const app = getApp()
      if (app) app.globalData.selectedDate = entry.date
      toastKey('editor.saved')
      setTimeout(() => {
        wx.navigateBack({ delta: 1, fail: () => wx.reLaunch({ url: '/pages/diary/index' }) })
      }, 250)
    } catch (e) {
      console.error('[editor] save failed', e)
      this.setData({ saving: false })
      toastKey('errors.storageFailed')
    }
  },

  noop() {},
})

import type { AILanguagePreference, Lang } from '../../src/models/types'
import { authService } from '../../src/services/auth'
import { journalRepo } from '../../src/services/journal'
import { mediaService } from '../../src/services/media'
import { settingsRepo } from '../../src/services/settings'
import { exportService } from '../../src/services/export'
import { resetDemoData } from '../../src/services/seed'
import { storageBytes } from '../../src/services/storage'
import { dict, getLanguage, setLanguage, setNavigationTitle } from '../../src/i18n/index'
import { dateKey, formatBytes } from '../../src/utils/date'
import { countMedia } from '../../src/domain/stats'
import { confirmDanger, copyText, toast, toastKey } from '../../src/utils/ui'
import { hideHomeButton } from '../../src/utils/nav'

const APP_VERSION = '1.0.0'

Page({
  data: {
    tr: {} as any,
    lang: 'zh-CN',
    userName: '',
    initial: 'R',
    entriesCount: 0,
    photosCount: 0,
    favoritesCount: 0,
    languageLabel: '',
    aiLanguageLabel: '',
    notifications: false,
    recycleCount: 0,
    storage: {
      total: '',
      media: '',
      meta: '',
      mediaShare: 0,
      metaShare: 0,
      mediaCount: 0,
    },
    version: APP_VERSION,
    versionLabel: '',
    recycleLabel: '',
    aiLanguageAuto: 'auto',
  },

  onLoad() {
    const lang = getLanguage()
    if (!authService.currentUser() && authService.isLoggedOut()) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    this.setData({ lang, tr: dict() })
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
    const user = authService.currentUser() || authService.ensureSession(lang)
    if (!user) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    const all = journalRepo.listAll()
    const active = all.filter((entry) => !entry.deletedAt)
    const mediaUsage = mediaService.usageForEntries(all)
    const meta = storageBytes()
    const total = mediaUsage.bytes + meta
    const mediaShare = total > 0 ? Math.round((mediaUsage.bytes / total) * 100) : 0
    const settings = settingsRepo.get()
    const languageLabel = lang === 'zh-CN' ? tr.languages.zhCN : tr.languages.en
    const aiLanguageLabel = settings.aiLanguage === 'auto'
      ? tr.profile.aiLanguageAuto
      : settings.aiLanguage === 'zh-CN' ? tr.languages.zhCN : tr.languages.en

    this.setData({
      tr,
      lang,
      userName: user.name,
      initial: (user.name || 'R').slice(0, 1).toUpperCase(),
      entriesCount: active.length,
      photosCount: countMedia(active, ['photo', 'handwriting']),
      favoritesCount: active.filter((entry) => entry.favorite).length,
      languageLabel,
      aiLanguageLabel,
      notifications: !!settings.notifications,
      aiLanguageAuto: settings.aiLanguage,
      recycleCount: journalRepo.listDeleted().length,
      storage: {
        total: formatBytes(total),
        media: formatBytes(mediaUsage.bytes),
        meta: formatBytes(meta),
        mediaShare,
        metaShare: total > 0 ? 100 - mediaShare : 0,
        mediaCount: mediaUsage.count,
      },
      version: APP_VERSION,
      versionLabel: tr.profile.version.replace('{version}', APP_VERSION),
      recycleLabel: tr.profile.recycleCount.replace('{count}', String(journalRepo.listDeleted().length)),
    })
    setNavigationTitle('nav.profile')
  },

  editName() {
    const tr = this.data.tr
    wx.showModal({
      title: tr.profile.nameLabel,
      editable: true,
      placeholderText: tr.profile.namePlaceholder,
      content: this.data.userName,
      confirmText: tr.profile.saveName,
      cancelText: tr.common.cancel,
      confirmColor: '#9C4A12',
      success: (res: any) => {
        if (!res.confirm) return
        const next = String(res.content || '').trim()
        if (!next) return
        authService.updateName(next)
        this.refresh()
      },
    })
  },

  pickLanguage() {
    const tr = this.data.tr
    const options = [tr.languages.zhCN, tr.languages.en]
    wx.showActionSheet({
      itemList: options,
      success: (res: any) => {
        const next: Lang = res.tapIndex === 0 ? 'zh-CN' : 'en'
        if (next === getLanguage()) return
        setLanguage(next)
        this.refresh()
      },
    })
  },

  pickAILanguage() {
    const tr = this.data.tr
    const options = [tr.profile.aiLanguageAuto, tr.languages.zhCN, tr.languages.en]
    wx.showActionSheet({
      itemList: options,
      success: (res: any) => {
        const value: AILanguagePreference = res.tapIndex === 0
          ? 'auto'
          : res.tapIndex === 1 ? 'zh-CN' : 'en'
        try {
          settingsRepo.update({ aiLanguage: value })
          this.refresh()
        } catch (e) {
          toastKey('errors.storageFailed')
        }
      },
    })
  },

  onNotifications(e: any) {
    try {
      settingsRepo.update({ notifications: !!e.detail.value })
      this.setData({ notifications: !!e.detail.value })
    } catch (err) {
      toastKey('errors.storageFailed')
    }
  },

  openPrivacy() {
    wx.navigateTo({ url: '/pages/privacy/index' })
  },

  openRecycle() {
    wx.navigateTo({ url: '/pages/recycle/index' })
  },

  openSearch() {
    wx.navigateTo({ url: '/pages/search/index' })
  },

  exportAll() {
    const entries = journalRepo.listActive()
    if (!entries.length) {
      toastKey('profile.exportEmpty')
      return
    }
    const text = exportService.buildText(entries, getLanguage())
    copyText(text).then((ok) => {
      if (ok) toastKey('profile.exportDone')
      else toastKey('errors.generic')
    })
  },

  resetDemo() {
    const tr = this.data.tr
    confirmDanger(tr.profile.resetTitle, tr.profile.resetBody, tr.profile.resetDemo).then((ok) => {
      if (!ok) return
      try {
        resetDemoData(getLanguage())
        const app = getApp()
        if (app) app.globalData.selectedDate = dateKey()
        this.refresh()
        toastKey('profile.resetDone')
      } catch (e) {
        console.error('[profile] reset failed', e)
        toastKey('errors.storageFailed')
      }
    })
  },

  comingSoon() {
    toast(this.data.tr.profile.comingSoon)
  },

  logout() {
    const tr = this.data.tr
    confirmDanger(tr.profile.logoutTitle, tr.profile.logoutBody, tr.profile.logout).then((ok) => {
      if (!ok) return
      authService.logout()
      wx.reLaunch({ url: '/pages/welcome/index' })
    })
  },
})

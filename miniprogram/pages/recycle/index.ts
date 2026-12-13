import { authService } from '../../src/services/auth'
import { journalRepo } from '../../src/services/journal'
import { mediaService } from '../../src/services/media'
import { getLanguage, dict, setNavigationTitle, t } from '../../src/i18n/index'
import { entryCardVM } from '../../src/domain/view-models'
import { confirmDanger, toast, toastKey } from '../../src/utils/ui'

Page({
  data: {
    tr: {} as any,
    lang: 'zh-CN',
    items: [] as any[],
    countLabel: '',
  },

  onLoad() {
    const user = authService.currentUser()
    if (!user) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    this.setData({ lang: getLanguage(), tr: dict() })
    this.refresh()
  },

  onShow() {
    if (!authService.currentUser() && authService.isLoggedOut()) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    this.refresh()
  },

  refresh() {
    const lang = getLanguage()
    const tr = dict()
    const deleted = journalRepo.listDeleted()
    const items = deleted.map((entry) => {
      const vm = entryCardVM(entry, lang)
      const visual = entry.media.find((m) => m.type === 'photo' || m.type === 'handwriting')
      return {
        id: entry.id,
        title: vm.title,
        preview: vm.preview,
        deletedLabel: vm.deletedLabel,
        thumb: visual ? visual.path : '',
        mediaCount: entry.media.length,
      }
    })
    this.setData({
      tr,
      lang,
      items,
      countLabel: items.length === 1
        ? tr.common.counts.oneEntry
        : t('common.counts.entries', { count: items.length }),
    })
    setNavigationTitle('recycle.title')
  },

  restore(e: any) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    const entry = journalRepo.restore(id)
    if (!entry) return
    const missing = entry.media.filter((item) => !mediaService.exists(item)).length
    if (missing > 0) {
      toast(t('recycle.restoredMissing', { count: missing }))
    } else {
      toastKey('recycle.restored')
    }
    this.refresh()
  },

  deleteForever(e: any) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    const tr = this.data.tr
    confirmDanger(tr.recycle.deleteTitle, tr.recycle.deleteBody, tr.recycle.deleteForever).then((ok) => {
      if (!ok) return
      const entry = journalRepo.purge(id)
      if (entry) {
        entry.media.forEach((item) => mediaService.remove(item))
      }
      toastKey('recycle.deletedForever')
      this.refresh()
    })
  },

  backToDiary() {
    wx.reLaunch({ url: '/pages/diary/index' })
  },
})

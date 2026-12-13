import { authService } from '../../src/services/auth'
import { journalRepo } from '../../src/services/journal'
import { mediaService } from '../../src/services/media'
import { storageBytes } from '../../src/services/storage'
import { getLanguage, dict, setNavigationTitle } from '../../src/i18n/index'
import { formatBytes } from '../../src/utils/date'
import { toastKey } from '../../src/utils/ui'

Page({
  data: {
    tr: {} as any,
    lang: 'zh-CN',
    sections: [] as any[],
    mediaLabel: '',
    metaLabel: '',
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
    this.refresh()
  },

  refresh() {
    const lang = getLanguage()
    const tr = dict()
    const all = journalRepo.listAll()
    const media = mediaService.usageForEntries(all)
    this.setData({
      tr,
      lang,
      mediaLabel: formatBytes(media.bytes),
      metaLabel: formatBytes(storageBytes()),
      sections: [
        {
          key: 'device',
          title: tr.privacy.deviceTitle,
          body: tr.privacy.deviceBody,
          icon: '/assets/icons/notebook.png',
          tone: 'blue',
        },
        {
          key: 'ai',
          title: tr.privacy.aiTitle,
          body: tr.privacy.aiBody,
          icon: '/assets/icons/sparkles.png',
          tone: 'lavender',
        },
        {
          key: 'permission',
          title: tr.privacy.permissionTitle,
          body: tr.privacy.permissionBody,
          icon: '/assets/icons/camera.png',
          tone: 'green',
        },
        {
          key: 'screenshot',
          title: tr.privacy.screenshotTitle,
          body: tr.privacy.screenshotBody,
          icon: '/assets/icons/lock.png',
          tone: 'yellow',
        },
        {
          key: 'future',
          title: tr.privacy.futureTitle,
          body: tr.privacy.futureBody,
          icon: '/assets/icons/cloud.png',
          tone: 'teal',
        },
      ],
    })
    setNavigationTitle('privacy.title')
  },

  openSettings() {
    wx.openSetting({
      fail: () => toastKey('errors.unsupported'),
    })
  },
})

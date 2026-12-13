import { authService } from '../../src/services/auth'
import { getLanguage, initI18n, dict, setLanguage, setNavigationTitle } from '../../src/i18n/index'

Page({
  data: {
    tr: {} as any,
    lang: 'zh-CN',
  },

  onLoad() {
    const lang = initI18n()
    this.setData({ lang, tr: dict() })
    setNavigationTitle('common.appName')
  },

  setLang(e: any) {
    const lang = e.currentTarget.dataset.lang
    if (!lang || lang === this.data.lang) return
    setLanguage(lang)
    this.setData({ lang, tr: dict() })
  },

  enter() {
    authService.login(getLanguage())
    wx.reLaunch({ url: '/pages/diary/index' })
  },
})

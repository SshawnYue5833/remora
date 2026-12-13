import { initI18n } from './src/i18n/index'
import { ensureSeeded } from './src/services/seed'
import { authService } from './src/services/auth'
import { runMaintenance } from './src/services/maintenance'
import { dateKey } from './src/utils/date'

App({
  globalData: {
    lang: 'zh-CN',
    selectedDate: '',
  },

  onLaunch() {
    let language: 'zh-CN' | 'en' = 'zh-CN'
    try {
      language = initI18n()
    } catch (e) {
      console.error('[app] i18n init failed', e)
    }
    this.globalData.lang = language
    this.globalData.selectedDate = dateKey()

    try {
      ensureSeeded(language)
    } catch (e) {
      console.error('[app] seed failed', e)
    }

    try {
      authService.ensureSession(language)
    } catch (e) {
      console.error('[app] session failed', e)
    }

    runMaintenance()
  },
})

import type { AppSettings, Lang } from '../models/types'
import { dict, getLanguage, setLanguage, t } from '../i18n/index'
import { settingsRepo } from './settings'

export interface LocalizationService {
  getLanguage(): Lang
  setLanguage(language: Lang): void
  getSettings(): AppSettings
  t(key: string, params?: Record<string, string | number>): string
  dict(): ReturnType<typeof dict>
}

class LocalLocalizationService implements LocalizationService {
  getLanguage(): Lang {
    return getLanguage()
  }

  setLanguage(language: Lang): void {
    setLanguage(language)
  }

  getSettings(): AppSettings {
    return settingsRepo.get()
  }

  t(key: string, params?: Record<string, string | number>): string {
    return t(key, params)
  }

  dict(): ReturnType<typeof dict> {
    return dict()
  }
}

export const localizationService: LocalizationService = new LocalLocalizationService()

import type { Lang } from '../models/types'
import { DICTS } from './locales/index'
import { translate } from './translate'
import { detectSystemLanguage } from './language'
import { settingsRepo } from '../services/settings'
import { bus } from '../utils/bus'

let current: Lang | null = null

export function initI18n(): Lang {
  const settings = settingsRepo.get()
  let lang = settings.language
  if (!lang) {
    lang = detectSystemLanguage()
    try {
      settingsRepo.setLanguage(lang)
    } catch (e) {
      console.error('[i18n] could not persist detected language', e)
    }
  }
  current = lang
  return lang
}

export function getLanguage(): Lang {
  if (!current) return initI18n()
  return current
}

export function setLanguage(lang: Lang): void {
  current = lang
  try {
    settingsRepo.setLanguage(lang)
  } catch (e) {
    console.error('[i18n] could not persist language', e)
  }
  bus.emit('language', lang)
}

export function dict(): typeof DICTS['en'] {
  return DICTS[getLanguage()]
}

export function t(key: string, params?: Record<string, string | number>): string {
  return translate(dict(), key, params)
}

export function setNavigationTitle(key: string): void {
  try {
    wx.setNavigationBarTitle({ title: t(key) })
  } catch (e) {
    /* title is cosmetic */
  }
}

import type { AppSettings, JournalDraft, Lang } from '../models/types'
import { KEYS } from './keys'
import { readValue, removeValue, writeValue } from './storage'

const DEFAULTS: AppSettings = {
  language: null,
  notifications: false,
  aiLanguage: 'auto',
  seeded: false,
  version: 1,
}

export interface SettingsRepository {
  get(): AppSettings
  update(patch: Partial<AppSettings>): AppSettings
  setLanguage(language: Lang): AppSettings
  getDraft(): JournalDraft | null
  saveDraft(draft: JournalDraft): void
  clearDraft(): void
}

class LocalSettingsRepository implements SettingsRepository {
  get(): AppSettings {
    return { ...DEFAULTS, ...readValue<Partial<AppSettings>>(KEYS.settings, {}) }
  }

  update(patch: Partial<AppSettings>): AppSettings {
    const next = { ...this.get(), ...patch, version: 1 }
    writeValue(KEYS.settings, next)
    return next
  }

  setLanguage(language: Lang): AppSettings {
    return this.update({ language })
  }

  getDraft(): JournalDraft | null {
    return readValue<JournalDraft | null>(KEYS.draft, null)
  }

  saveDraft(draft: JournalDraft): void {
    writeValue(KEYS.draft, draft)
  }

  clearDraft(): void {
    removeValue(KEYS.draft)
  }
}

export const settingsRepo: SettingsRepository = new LocalSettingsRepository()

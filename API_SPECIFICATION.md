# Remora — Service API Specification

This document describes the service contracts used by the MVP and the future
backend integration points. **No backend is implemented in this version.** All
current implementations are local (`Local*` / `Mock*`) and make no network
requests.

Types are defined in `miniprogram/src/models/types.ts`.

## 1. AuthenticationService

```ts
interface AuthenticationService {
  currentUser(): UserProfile | null
  login(language: 'zh-CN' | 'en'): UserProfile
  logout(): void
  ensureSession(language: 'zh-CN' | 'en'): UserProfile | null
  updateName(name: string): UserProfile | null
  isLoggedOut(): boolean
}
```

- MVP: `MockAuthenticationService` auto-creates `demo-user`, stores
  `remora.v1.user` + `remora.v1.session`.
- Future: WeChat login/code exchange; session token; logout revokes. The local
  diary must remain available unless the user explicitly opts into sync.

## 2. JournalRepository

```ts
interface JournalRepository {
  listAll(): JournalEntry[]
  listActive(): JournalEntry[]
  listDeleted(): JournalEntry[]
  get(id: string): JournalEntry | null
  save(entry: JournalEntry): JournalEntry
  create(patch: Partial<JournalEntry>): JournalEntry
  update(id: string, patch: Partial<JournalEntry>): JournalEntry | null
  softDelete(id: string): void
  restore(id: string): JournalEntry | null
  purge(id: string): JournalEntry | null
  purgeExpired(retentionDays?: number): JournalEntry[]
  datesWithEntries(): string[]
  saveAnalysis(id: string, analysis: AIAnalysis): JournalEntry | null
}
```

Errors: storage failures throw; pages catch and show a localized error.

Future remote counterpart must support optimistic local writes, conflict
metadata (`updatedAt`, revision id) and an explicit sync/merge policy.

## 3. MediaStorageService

```ts
interface MediaStorageService {
  importTempFile(tempPath: string, type: MediaType, meta?: Partial<MediaItem>): Promise<MediaItem>
  copyToMedia(tempPath: string, extensionHint?: string): Promise<{ path: string; size: number }>
  exists(item: MediaItem): boolean
  remove(item: MediaItem): void
  usageForEntries(entries: JournalEntry[]): { bytes: number; count: number }
  clearAllLocalMedia(): void
  mediaDir(): string
  ensureDemoTone(): string | null
}
```

Contract:

- `importTempFile` must copy before returning; temporary paths are never stored.
- `remove` only deletes `storage: 'local'` paths inside the media directory.
- `exists` returns true for bundled package assets.
- `usageForEntries` sums local main files and thumbnails while ignoring missing
  files.
- No method may upload or transmit media.

Future: a backup implementation would be a separate, opt-in service; it must not
change the local-only default of `MediaStorageService`.

## 4. AIAnalysisService

```ts
interface AIAnalysisService {
  analyze(
    entry: JournalEntry,
    options: { language: 'auto' | 'zh-CN' | 'en'; uiLanguage: 'zh-CN' | 'en' },
  ): Promise<AIAnalysis>
}
```

- MVP: deterministic local mock with a short delay.
- Contract: never mutate the entry, never apply suggested mood, always set
  `entryUpdatedAt` to the entry's current `updatedAt`.
- Failure: reject; UI keeps existing analysis and shows a retry action.
- Future real service requirements: explicit user action, informed consent,
  clear data-transfer disclosure, language selection, no hidden media upload.

## 5. MoodRepository

```ts
interface MoodRepository {
  list(): MoodRecord[]
  addCheckIn(moodId: MoodId, intensity: number, date?: string): MoodRecord
  remove(id: string): void
  removeForEntry(entryId: string): void
  upsertEntryMood(entry: JournalEntry): void
}
```

- Check-ins are manual records.
- Entry moods are mirrored with `entryId`.
- AI suggestions are not persisted as mood records in the MVP.
- The repository must never overwrite a manual mood.

## 6. SettingsRepository

```ts
interface SettingsRepository {
  get(): AppSettings
  update(patch: Partial<AppSettings>): AppSettings
  setLanguage(language: 'zh-CN' | 'en'): AppSettings
  getDraft(): JournalDraft | null
  saveDraft(draft: JournalDraft): void
  clearDraft(): void
}
```

- Defaults: `language: null`, `notifications: false`, `aiLanguage: 'auto'`,
  `seeded: false`.
- Language writes are authoritative and are not overwritten by detection.
- Drafts are a single local object, only for new pages.

## 7. SpeechRecognitionService

```ts
interface SpeechRecognitionService {
  transcribe(durationMs: number, language: 'zh-CN' | 'en'): Promise<{ text: string; mock: boolean }>
}
```

- MVP returns a clearly labelled demo transcript; audio is never uploaded.
- The future implementation must be an explicit local/native option or have an
  explicit consent flow; `mock` must remain honest in the UI.

## 8. ExportService

```ts
interface ExportService {
  buildText(entries: JournalEntry[], language: 'zh-CN' | 'en'): string
}
```

- Builds a plain-text snapshot of active entries.
- MVP writes it to the clipboard via `wx.setClipboardData`.
- Future file/share export must remain local-first and never silently upload.

## 9. LocalizationService

```ts
interface LocalizationService {
  getLanguage(): 'zh-CN' | 'en'
  setLanguage(language: 'zh-CN' | 'en'): void
  getSettings(): AppSettings
  t(key: string, params?: Record<string, string | number>): string
  dict(): Dictionary
}
```

This is a thin wrapper over the `src/i18n` functions. Only two UI languages are
valid; invalid values are rejected by types and by detection fallback.

## 10. Error model

Local service failures are thrown/rejected and surfaced by pages as localized
messages. A future remote API should return a structured error:

```ts
interface ServiceError {
  code:
    | 'UNAUTHORIZED'
    | 'NOT_FOUND'
    | 'CONFLICT'
    | 'QUOTA_EXCEEDED'
    | 'NETWORK'
    | 'VALIDATION'
    | 'UNAVAILABLE'
  message: string          // developer-facing
  retryable: boolean
}
```

The UI must map errors to localized user-facing copy and must never expose raw
server messages or secrets.

## 11. Versioning

- Local storage keys are namespaced `remora.v1.*`.
- A future migration should version the entry schema and preserve original text.
- Backend API versions are out of scope for the MVP; if added, use additive
  changes and explicit client capability negotiation.

## 12. Non-goals confirmed

- No API keys or secrets in the Mini Program.
- No `wx.request`, `wx.uploadFile`, cloud storage or external AI calls.
- No automatic sync/backup.
- No payment or subscription implementation.

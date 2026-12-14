# Remora — Architecture

## 1. Platform and build

- Native WeChat Mini Program (`compileType: "miniprogram"`).
- Mini Program root: `miniprogram/`.
- TypeScript is compiled by WeChat DevTools through
  `setting.useCompilerPlugins: ["typescript"]`.
- No framework runtime, no npm package inside the Mini Program, no WebView shell.
- Base library exercised: **3.18.2**.
- Navigation uses WeChat's standard navigation bar, plus a custom in-page bottom
  navigation component. There is no native `tabBar`; the four tab pages are
  roots opened with `wx.reLaunch`, and the native “back home” button is hidden
  with `wx.hideHomeButton()`.

## 2. Layers

```
┌──────────────────────────────────────────────────────────┐
│ pages/ + components/                                     │
│ WXML/WXSS presentation, page lifecycle, UI state        │
└───────────────┬──────────────────────────────────────────┘
                │ page data / component events
┌───────────────▼──────────────────────────────────────────┐
│ src/domain/                                               │
│ pure stats, mood metadata, card view-models              │
└───────────────┬──────────────────────────────────────────┘
                │ plain objects/functions
┌───────────────▼──────────────────────────────────────────┐
│ src/services/                                             │
│ repositories, local media, mock AI/companion, auth,      │
│ seed, export, settings, maintenance                      │
└───────────────┬──────────────────────────────────────────┘
                │
┌───────────────▼──────────────────────────────────────────┐
│ storage adapter  │  WeChat device APIs  │  i18n locale   │
│ wx.*StorageSync  │  FS / recorder / audio│  dictionaries  │
└──────────────────┴───────────────────────┴────────────────┘
```

### Presentation

Pages own their UI state. Components are reusable and mostly receive prepared
values:

- `bottom-nav` — four tab roots plus a raised centre **+** (new-entry editor), full-width rounded-top bar, Home/Explore/Journey/Profile labels, Icons8 icons (filled navy active, grey outline idle), reLaunch navigation.
- `calendar-panel` — self-contained week/month state, swipe handling and
  `select`/`expand` events.
- `mood-selector` — 3×3 custom mood grid, emits `change`.
- `diary-card` — presentation-only entry card, emits `open`.
- `empty-state` — illustration, copy and optional action.

### Domain

Pure TypeScript with no `wx` dependency:

- `date.ts` — local date keys, Monday-first weeks, 42-cell month grids,
  locale-aware labels/time, durations, byte formatting.
- `stats.ts` — day/week/month aggregation, media counts, tags, mood
  distribution, on-this-day, search.
- `moods.ts` — mood labels/icons/tones.
- `view-models.ts` — diary-card view model, deleted label, thumbnails.
- `i18n/translate.ts` — dictionary lookup, interpolation, language detection.

This layer is compiled and tested under Node by `scripts/run-tests.mjs`.

### Services

Interfaces are in the same files as their local implementations; future backend
implementations can replace them without changing pages.

| Interface | MVP implementation |
|---|---|
| `AuthenticationService` | `MockAuthenticationService` |
| `JournalRepository` | `LocalJournalRepository` |
| `MediaStorageService` | `LocalMediaStorageService` |
| `AIAnalysisService` | `MockAIAnalysisService` |
| `MoodRepository` | `LocalMoodRepository` |
| `SettingsRepository` | `LocalSettingsRepository` |
| `SpeechRecognitionService` | `MockSpeechRecognitionService` |
| `ExportService` | `LocalExportService` |
| `LocalizationService` | `LocalLocalizationService` |

Singletons exported from `src/services/*` are used directly by pages. The
storage adapter in `services/storage.ts` isolates `wx.getStorageSync` /
`wx.setStorageSync` and logging.

## 3. Data flow

1. Page `onLoad` checks the local session and language, then populates data.
2. Page `onShow` re-reads repositories so returning from an editor, detail,
   search or settings always shows fresh data.
3. UI events update page data and call repositories.
4. Repository writes are synchronous (`StorageSync`) so a saved page is durable
   when the save handler returns.
5. Language changes call `setLanguage`, persist settings, update the current
   page and emit `bus.emit('language')`. Other tab pages refresh on show; the
   diary page also subscribes while alive.
6. There is no global state manager or two-way binding beyond page data.

## 4. Navigation model

- Four tab roots: `/pages/diary/index`, `/pages/wellbeing/index`,
  `/pages/insights/index`, `/pages/profile/index`.
- Bottom nav uses `wx.reLaunch` so a tab is always a root (no stray back arrow).
- The native home button on reLaunched non-tab roots is hidden in each tab's
  `onShow`.
- Subpages use `wx.navigateTo`: editor, detail, search, recycle, companion,
  handwriting, privacy, welcome. The nav bar back arrow returns to the caller.
- Editor/handwriting use an event channel (`navigateTo({ events })`) to return a
  saved handwriting temp path.

## 5. Multimedia pipeline

```
wx.chooseMedia / recorder / canvas
        │ temporary path
        ▼
fs.copyFile → ${wx.env.USER_DATA_PATH}/remora-media/<id>.<ext>
        │
        ▼
MediaItem { path, storage: 'local', size, duration, thumbPath… }
        │
        ├─ saved in JournalEntry.media
        ├─ rendered with <image>/<video>/innerAudioContext
        └─ removed only on permanent deletion or confirmed media removal + save
```

- Video thumbnails from `chooseMedia` are copied into the same directory.
- Handwriting is exported with `wx.canvasToTempFilePath` at 2× then copied.
- Recycle-bin soft delete keeps files; permanent delete unlinks them.
- Missing local files are detected with `fs.accessSync` and rendered as
  “media unavailable”; the app never crashes on a missing file.

## 6. AI mock pipeline

- Only a button in Detail calls `aiService.analyze()`.
- The mock waits briefly, chooses a response language
  (`aiLanguage` preference → detected page language → UI language), and builds a
  deterministic `AIAnalysis` from a hash of the entry and localized templates.
- `journalRepo.saveAnalysis` stores it separately without bumping `updatedAt`.
- If `analysis.entryUpdatedAt !== entry.updatedAt`, the UI shows “outdated”.
- Applying refined text is a separate user confirmation and bumps `updatedAt`.
- Seed data uses the same builder, so demo analyses are deterministic and
  localized.

## 7. Localization pipeline

- `initI18n()` reads settings; if absent, detects WeChat/system language and
  persists it.
- `t(key, params)` resolves TypeScript strings; `dict()` supplies the full
  dictionary to WXML as `tr`.
- Every page receives `tr` and sets its navigation title; keyword parity between
  the two dictionaries is enforced by tests.
- Date helpers read the dictionary arrays directly to stay pure and testable.

## 8. Error handling

- Media pickers: cancel is ignored; permission errors open a localized help
  modal with an Open Settings action; other errors show a localized toast.
- File copy failures show a copy-failed toast; partial successes are kept.
- Storage writes are wrapped; pages show a local-storage error toast.
- Recorder errors dismiss the overlay and show permission/error guidance.
- Missing media is a first-class UI state rather than a crash.
- AI failures leave the old analysis intact and expose a retry action.
- Destructive actions use a shared confirmation modal.

## 9. Testing architecture

- `tests/core.ts` imports only pure modules and exercises localization, dates,
  stats, view models, AI/companion and export.
- `scripts/run-tests.mjs` compiles the pure subset with `tsconfig.test.json`,
  runs it, then performs static checks (JSON, components, assets, prohibited
  APIs, Japanese kana absence, i18n keys, WXML handlers, package size).
- `scripts/e2e.cjs` connects to DevTools automation and drives real pages;
  `persistence.cjs`, `media-test.cjs`, `nav-test.cjs` cover restart, media and
  tab roots.
- Screenshots under `design/` are visual evidence, not packaged assets.

## 10. Key constraints and decisions

- Directory imports must include `/index` because WeChat's module loader does
  not resolve directory imports. All imports were normalised after an initial
  blank-screen failure.
- WXML does not support object literals or method calls inside bindings; keys
  and labels are prepared in TypeScript.
- Custom components are not selectable from page automation selectors; tests use
  `getCurrentPages()[..].selectComponent('#id')` for component interactions.
- Bundled demo media is local package content; user media is copied to the
  writable local filesystem.
- ReLaunch tab navigation intentionally drops per-tab scroll state in exchange
  for a clean root navigation bar.

## 11. Future integration points

- Swap `MockAuthenticationService` for a real WeChat login service.
- Add an `HttpJournalRepository` implementing the same interface, with explicit
  opt-in sync; keep local-first defaults.
- Add a real `AIAnalysisService` only with informed consent and explicit media/
  text transfer rules; the current UI already treats AI output as separate.
- Replace the mock speech service with a native/offline recognizer if the
  platform permits; keep the no-upload default.

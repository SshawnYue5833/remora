# Remora — Technical Architecture Documentation (Production)

> Related functional document: [FEATURES.md](FEATURES.md)
>
> Scope: current repository `d:\Projects_Wechat\remora`. Everything below is derived from source/config/tests; **Inferred**/**TBD** items are repeated in [Open Questions / Assumptions](#23-open-questions--assumptions).

---

## 1. Architecture Overview

Remora is a **client-only, local-first native WeChat Mini Program** with three layers plus platform adapters:

- **Presentation**: 10 pages (`miniprogram/pages/*`) and 5 reusable components (`miniprogram/components/*`) built with WXML/WXSS and TypeScript, owned UI state via `setData`.
- **Domain**: pure TypeScript helpers for mood metadata, statistics/search aggregations and card view-models (`miniprogram/src/domain/*`).
- **Services**: module-level singletons for journal entries, mood records, settings/drafts, mock local auth, media file storage, export, demo seeding, startup maintenance and local speech transcript (`miniprogram/src/services/*`).
- **Storage/Platform**: WeChat local storage (`wx.*StorageSync`) for JSON; `wx.env.USER_DATA_PATH/remora-media/` for binary media; WeChat media/canvas/audio/recorder/UI APIs.

There is **no backend, cloud database, network call, WebView shell or runtime npm dependency**. TypeScript is compiled inside WeChat Developer Tools through `setting.useCompilerPlugins: ["typescript"]` (`project.config.json`). Root npm scripts provide tests and asset tooling only.

---

## 2. Tech Stack and Key Dependencies

| Area | Technology | Evidence |
|---|---|---|
| Platform | Native WeChat Mini Program, base library `3.18.2`, `miniprogramRoot: miniprogram/` | `project.config.json` |
| Language | TypeScript ES2020 / CommonJS (`strict: false`) | `tsconfig.json` |
| Build | DevTools `typescript` compiler plugin; `nodeModules: false`, minify flags on | `project.config.json` |
| UI | WXML, WXSS, custom components, `style: "v2"`, `lazyCodeLoading: "requiredComponents"` | `miniprogram/app.json` |
| State/persistence | Page data + `App.globalData`; `wx.getStorageSync/setStorageSync/removeStorageSync`; `wx.getFileSystemManager` | `app.ts`, `src/services/storage.ts`, `src/services/media.ts` |
| Platform APIs | `wx.chooseMedia` (fallback `chooseImage`/`chooseVideo`), `wx.getRecorderManager`, `wx.createInnerAudioContext`, canvas, `wx.previewImage`, `wx.previewMedia`, `wx.setClipboardData`, `wx.openSetting`, `wx.enableAlertBeforeUnload` | `src/utils/media-ui.ts`, `src/utils/audio.ts`, pages |
| Localization | Custom dictionaries (`en`, `zh-CN`), detection, interpolation, language event bus | `src/i18n/*`, `src/utils/bus.ts` |
| Tests (dev) | Node runner compiles `tsconfig.test.json`, runs 70 logic assertions + static project checks | `scripts/run-tests.mjs`, `tests/core.ts` |
| E2E/visual (dev) | `miniprogram-automator` ^0.12.1 over DevTools automation WebSocket `ws://127.0.0.1:9420` | `scripts/e2e.cjs`, `media-test.cjs`, `persistence.cjs`, `final-visual.cjs` |
| Dev tooling | `typescript` ^5.6.0, `pngjs` ^7.0.0; asset scripts use local Chrome/Edge and ffmpeg | `package.json`, `scripts/generate-assets.mjs`, `build-wordmark.cjs`, `build-checkin-scene.cjs`, `build-quiet-sky.cjs` |
| Backend / API / CI | **None** — local JSON + local files; no CI configuration found | static test bans network calls; repository listing |

---

## 3. Repository / Folder Structure

```text
remora/
├─ miniprogram/                         # Packaged Mini Program root
│  ├─ app.ts                            # onLaunch: i18n → seed → session → maintenance
│  ├─ app.json                          # 10 pages, window config, lazyCodeLoading
│  ├─ app.wxss                          # Global design tokens and base styles
│  ├─ sitemap.json                      # WeChat sitemap config
│  ├─ assets/
│  │  ├─ icons/                         # Local UI icon PNGs
│  │  ├─ moods/                         # 9 mood face PNGs
│  │  ├─ illustrations/                 # check-in scene, quiet sky, empty notebook
│  │  ├─ demo/                          # Bundled demo photos and video
│  │  └─ brand-wordmark.png             # Pre-rendered brand wordmark
│  ├─ components/
│  │  ├─ calendar-panel/                # Week strip + expandable month calendar
│  │  ├─ diary-card/                    # Entry card presentation
│  │  ├─ mood-selector/                 # 3×3 mood grid
│  │  ├─ empty-state/                   # Illustration + copy + optional action
│  │  └─ home-fab/                      # Floating Home button
│  ├─ pages/
│  │  ├─ diary/                         # Home + calendar + quick check-in + Quiet Corner
│  │  ├─ welcome/                       # Landing, language choice, local login
│  │  ├─ editor/                        # Create/edit page, media capture, drafts
│  │  ├─ detail/                        # Read-only page view + favourite/edit/delete
│  │  ├─ insights/                      # Week/month stats, mood mix, favourites
│  │  ├─ search/                        # Text search + filter sheet
│  │  ├─ recycle/                       # Deleted pages restore/delete forever
│  │  ├─ handwriting/                   # Ink canvas editor
│  │  ├─ profile/                       # Profile, settings, storage, export, reset, logout
│  │  └─ privacy/                       # Privacy explanation + storage usage
│  ├─ src/
│  │  ├─ models/types.ts                # Data interfaces + MOOD_IDS/MOOD_TONE
│  │  ├─ domain/
│  │  │  ├─ moods.ts                    # Mood options/labels/tones
│  │  │  ├─ stats.ts                    # Entry/mood aggregations, search, summaries
│  │  │  └─ view-models.ts              # EntryCardVM builder (palette/thumbs/counts)
│  │  ├─ services/
│  │  │  ├─ storage.ts                  # Safe read/write/remove + storageBytes
│  │  │  ├─ keys.ts                     # remora.v1.* keys, media dir, retention days
│  │  │  ├─ journal.ts                  # LocalJournalRepository CRUD + recycle + mood mirror
│  │  │  ├─ moods.ts                    # LocalMoodRepository (list/mirror/remove)
│  │  │  ├─ settings.ts                 # AppSettings + single draft persistence
│  │  │  ├─ auth.ts                     # Mock local profile/session/loggedOut
│  │  │  ├─ media.ts                    # Local media copy/exists/remove/usage/demo WAV
│  │  │  ├─ speech.ts                   # Local demo transcript service
│  │  │  ├─ export.ts                   # Plain-text export builder
│  │  │  ├─ seed.ts                     # Demo seeding + resetDemoData
│  │  │  └─ maintenance.ts              # Startup purge of expired recycle entries/media
│  │  ├─ i18n/
│  │  │  ├─ index.ts                    # Current language, init/get/set, dict/t, title helper
│  │  │  ├─ language.ts                 # System language detection
│  │  │  ├─ translate.ts                # translate, mapSystemLanguage, fill
│  │  │  └─ locales/{en.ts, zh-CN.ts, index.ts}
│  │  └─ utils/
│  │     ├─ date.ts                     # dateKey/math, week/month grids, labels, formatting, expiry
│  │     ├─ id.ts                       # newId(prefix)
│  │     ├─ bus.ts                      # Tiny event emitter (language event)
│  │     ├─ audio.ts                    # InnerAudioContext controller factory
│  │     ├─ media-ui.ts                 # Media pickers, normalization, preview helpers
│  │     ├─ nav.ts                      # hideHomeButton()
│  │     └─ ui.ts                       # toast/modal/confirmDanger/permission help/error classification/haptic/copyText
│  └─ typings/index.d.ts                # Ambient wx/App/Page/Component declarations
├─ tests/core.ts                        # Pure logic + localization assertions (70)
├─ scripts/
│  ├─ run-tests.mjs                     # Test build + logic run + static project checks
│  ├─ e2e.cjs / media-test.cjs / persistence.cjs / final-visual.cjs
│  └─ generate-assets.mjs / fetch-icons8.mjs / build-wordmark.cjs / build-checkin-scene.cjs / build-quiet-sky.cjs
├─ design/
│  ├─ fonts/                            # Caveat Brush font + OFL attribution
│  ├─ icons8/                           # Icon source/attribution
│  └─ icons-original/                   # Backed-up icon originals used by icon fetch script
├─ docs/
│  ├─ FEATURES.md                       # Functional documentation
│  └─ ARCHITECTURE.md                   # This document
├─ project.config.json                  # DevTools config (miniprogramRoot, appid, libVersion, TS plugin)
├─ project.private.config.json          # Local DevTools overrides (gitignored)
├─ package.json / package-lock.json     # Dev-only test & asset tooling
├─ tsconfig.json / tsconfig.test.json   # Source / test compile configs
├─ README.md                            # Quick start + documentation links
└─ .gitignore / .test-build/ (generated)
```

---

## 4. System Context Diagram

```mermaid
flowchart TB
  User["Diary user on WeChat"]
  Dev["Developer / QA"]

  subgraph Device["WeChat client runtime (device)"]
    subgraph Remora["Remora Mini Program (miniprogram/)"]
    end
    LocalJSON["WeChat local storage<br/>remora.v1.*"]
    LocalFiles["User file system<br/>USER_DATA_PATH/remora-media/"]
    WXAPIs["WeChat APIs<br/>media picker, recorder, audio, canvas, clipboard, settings"]
  end

  DevTools["WeChat Developer Tools<br/>TypeScript compile, preview, upload"]
  Tooling["Node.js tooling<br/>npm test, E2E scripts, asset scripts"]
  LocalTools["Build-time tools<br/>Icons8 download, Chrome/Edge, ffmpeg, Caveat Brush"]

  User -->|"read, write, attach media"| Remora
  Remora -->|"read/write JSON"| LocalJSON
  Remora -->|"copy/read/unlink files"| LocalFiles
  Remora -->|"wx.* calls"| WXAPIs
  Dev -->|"compile, preview, package"| DevTools
  DevTools -->|"packages miniprogram/"| Remora
  Dev -->|"runs"| Tooling
  Tooling -->|"automation WebSocket :9420"| DevTools
  Tooling -->|"generates vendored assets"| LocalTools
  LocalTools -->|"assets committed into miniprogram/assets/"| Remora

  Note["No backend, cloud, network request or remote service at runtime."]
  Remora -.- Note
```

---

## 5. Container / Component Diagram

```mermaid
flowchart TB
  subgraph Presentation["Presentation layer"]
    Diary["pages/diary<br/>Home, calendar, quick check-in, Quiet Corner"]
    Welcome["pages/welcome"]
    Editor["pages/editor"]
    Detail["pages/detail"]
    Insights["pages/insights"]
    Search["pages/search"]
    Recycle["pages/recycle"]
    Handwriting["pages/handwriting"]
    Profile["pages/profile"]
    Privacy["pages/privacy"]
    Comp["components:<br/>calendar-panel, diary-card, mood-selector,<br/>empty-state, home-fab"]
  end

  subgraph Domain["Domain layer (pure TS)"]
    Stats["stats.ts"]
    Moods["moods.ts"]
    VM["view-models.ts"]
  end

  subgraph Services["Service layer (singletons)"]
    Journal["journal.ts"]
    MoodRepo["moods.ts"]
    Settings["settings.ts"]
    Auth["auth.ts"]
    Media["media.ts"]
    Speech["speech.ts"]
    Export["export.ts"]
    Seed["seed.ts"]
    Maint["maintenance.ts"]
  end

  subgraph Infra["Cross-cutting / infrastructure"]
    I18n["src/i18n"]
    Utils["src/utils"]
    Storage["storage.ts"]
    Keys["keys.ts"]
    Types["models/types.ts"]
  end

  subgraph Platform["WeChat platform"]
    WXStorage[("local storage")]
    WXFS[("USER_DATA_PATH files")]
    WXMedia["Media/recorder/audio/canvas APIs"]
    WXUI["Toast/modal/clipboard/settings/navigation"]
  end

  AppEntry["app.ts onLaunch"] --> Seed
  AppEntry --> Auth
  AppEntry --> Maint
  AppEntry --> I18n

  Diary --> Stats & VM & Moods & Journal & Settings & Auth & I18n & Utils
  Diary --> Comp
  Welcome --> Auth & I18n
  Editor --> Journal & Media & Settings & Speech & Auth & I18n & Utils
  Editor --> Comp
  Detail --> Journal & Media & Auth & I18n & Utils
  Insights --> Journal & MoodRepo & Stats & Auth & I18n & Utils
  Search --> Journal & Stats & VM & Moods & Auth & I18n
  Recycle --> Journal & Media & VM & Auth & I18n & Utils
  Handwriting --> Auth & I18n & Utils
  Profile --> Journal & Media & Settings & Auth & Export & Seed & Storage & Stats & I18n & Utils
  Profile --> Comp
  Privacy --> Journal & Media & Storage & Auth & I18n

  Journal --> Storage & MoodRepo & Keys
  MoodRepo --> Storage & Keys
  Settings --> Storage & Keys
  Auth --> Storage & Keys
  Media --> WXFS
  Seed --> Journal & Settings & Media & Storage
  Export --> I18n & Utils

  Storage --> WXStorage
  Journal --> WXStorage
  MoodRepo --> WXStorage
  Settings --> WXStorage
  Auth --> WXStorage
  Seed --> WXStorage

  Editor --> WXMedia
  Detail --> WXMedia
  Diary --> WXMedia
  Handwriting --> WXMedia
  WXUI -.-> Diary & Profile & Editor & Recycle & Detail
```

---

## 6. Module Responsibilities and Boundaries

| Module | Responsibility | Boundaries / notes |
|---|---|---|
| `app.ts` | Launch sequence: init i18n, seed sample data, ensure session, maintenance; `globalData.lang`, `globalData.selectedDate`. | Every startup step guarded by try/catch so failures log and continue. |
| `pages/diary` | Home state: selected date, calendar events, entry cards, draft banner, quick check-in sheet, Quiet Corner overlay (breathe/ripple/cloud), quiet-space measurement, floating actions. | Owns many timers/rAF loops cleaned on hide/close/unload; refreshes on `onShow` and `bus` language event. |
| `pages/editor` | Entry form state, validation, draft debounce, photo/video/voice/handwriting intake, recorder lifecycle, audio playback, demo transcript, save. | Temp files always copied via `mediaService.importTempFile` before storing; removed media deleted only after save succeeds. |
| `pages/detail` | Entry presentation, favourite toggle, edit/delete actions, photo/video/audio display, missing-media states, audio controller. | No editing in place; delegates to editor. |
| `pages/insights` | Week/month range calculation, bar data + selection, mood distribution, recap counts, favourites list. | Pure derivation per refresh from active entries + mood records; no chart library. |
| `pages/search` | Query input (debounced), filter sheet drafts/commit, result cards, counts. | Uses `searchEntries` over active entries. |
| `pages/recycle` | Deleted list, restore, permanent delete. | Media files removed only on purge; restore checks missing files. |
| `pages/profile` | Name edit, language, notifications flag, storage usage, export, reset demo, placeholder future rows, about, logout. | Root page reached via `reLaunch`; uses home-fab. |
| `pages/privacy` | Informational privacy cards + storage usage + open settings. | Informational. |
| `pages/handwriting` | Canvas ink capture, 5 colours, undo/clear, export 2× PNG via event channel. | Caller imports temp file. |
| `pages/welcome` | Brand landing, language choice, local login. | Guard target when logged out. |
| `components/calendar-panel` | Self-contained week strip + month grid state, swipe, navigation, emits `select` / `expand`. | Props in, events out. |
| `components/mood-selector` | 3×3 mood grid; emits `change`. | Uses `MOOD_IDS` / `MOOD_TONE`. |
| `components/diary-card`, `empty-state`, `home-fab` | Presentation widgets; `diary-card`/`empty-state` emit events; `home-fab` reLaunches Home. | |
| `src/domain/stats.ts` | Active filtering, day lists, date set, media counts, mood distribution/dominant mood, weekly summary, search, today summary. | Pure; unit-tested. |
| `src/domain/moods.ts` | `moodOptions`, `moodLabel`, `moodTone`. | Pure metadata helpers. |
| `src/domain/view-models.ts` | `entryCardVM`: title fallback, preview slice 140, stamp, mood, deterministic palette (`hash % 6`), thumbs cap 3 + extra, media counts, audio duration, tags cap 3, deleted label. | Pure; unit-tested. |
| `src/services/storage.ts` | Safe `readValue` fallback, `writeValue` (throws), `removeValue` logged, `storageBytes` (KB×1024 from WeChat info). | No encryption. |
| `src/services/journal.ts` | Whole-array entry repository over `remora.v1.entries`: list active/deleted/all sorted, get/save/create/update, soft delete, restore, purge, purge expired, dates with entries. Saving also mirrors or removes mood records. | Sync storage per call. |
| `src/services/moods.ts` | Whole-array mood repository over `remora.v1.moods`: sorted list, remove by entry, upsert entry mood (`mood-<entryId>`, clamped intensity 1–5). | AI/manual check-in methods removed; MoodRecord.source is `'manual'`. |
| `src/services/settings.ts` | Defaults `{language:null, notifications:false, seeded:false, version:1}` merged with stored settings; update; language; draft get/save/clear. | Single draft key. |
| `src/services/auth.ts` | Local profile (`demo-user`), login/logout/ensureSession/currentUser/updateName (trim, 24 chars), `loggedOut` flag. | Not real authentication; logout keeps data. |
| `src/services/media.ts` | Media dir `${USER_DATA_PATH}/remora-media`; copy temp→persistent with unique id; `exists` (bundled true, local via fs access); safe `remove` only local under media dir; `usageForEntries` unique path bytes/count; `clearAllLocalMedia`; `ensureDemoTone` synthesizes 6 s 16 kHz mono WAV. | Never deletes bundled assets or outside paths. |
| `src/services/speech.ts` | `transcribe(durationMs, language)` waits 500 ms and returns localized demo transcript + `mock: true`. | UI labels it as demo. |
| `src/services/export.ts` | Builds clipboard plain text: header date, separator, newest-first active entries with date/time/title/body/mood/place/tags/media types/separator. | Pure; unit-tested. |
| `src/services/seed.ts` | Builds 22 demo entries (20 active, 2 soft-deleted across relative days incl. 365/366 days ago) with bundled media + one generated local WAV; mirrors moods + extra seed check-ins; writes demo user if absent; sets `seeded`; `ensureSeeded`, `resetDemoData`. | `resetDemoData` clears media dir and entries/moods/draft keys then reseeds; preserves language/notification settings and existing user name. |
| `src/services/maintenance.ts` | `runMaintenance`: purge entries deleted > 30 days and remove their local media. | Catches/logs errors. |
| `src/services/keys.ts` | Storage keys `remora.v1.{entries,moods,settings,user,session,loggedOut,draft}`; `MEDIA_DIR_NAME = 'remora-media'`; `RECYCLE_RETENTION_DAYS = 30`. | |
| `src/i18n/*` | Current language (`zh-CN`/`en`), system detection, dict/t with `{param}` interpolation, event emit on set, `setNavigationTitle` currently sets blank title `" "`. | Non-UI text detection removed with previous features. |
| `src/utils/*` | Date utilities, id generator, bus, audio controller factory, media pickers/preview, UI toast/modal/errors/haptic/clipboard, hideHomeButton. | `ui.ts` classifies cancel vs permission errors. |
| `models/types.ts` | `Lang`, `MoodId`, `MOOD_IDS`, `MOOD_TONE`, `MediaType`, `MediaItem`, `JournalEntry`, `MoodRecord`, `UserProfile`, `AppSettings`, `JournalDraft`. | Shared types. |

---

## 7. Data Flow for Critical User Journeys

### 7.1 App launch
1. `onLaunch` → `initI18n()`: read `settings.language`; if null detect system language and persist.
2. `ensureSeeded(language)`: if `settings.seeded` false and no stored entries → `seedDemo` writes 22 entries, generated demo WAV + mood records, creates demo user if missing, sets `seeded: true`.
3. `authService.ensureSession(language)`: if `loggedOut` true returns null; else returns existing user/session or logs in creating `demo-user`.
4. `runMaintenance()`: purges entries with `deletedAt` older than 30 days and removes their local media.
5. Home page `onShow` checks auth/loggedOut guard, then `refresh()` loads active entries, computes selected-day cards, dates with entries, drafts, summaries; sets `selectedDate` in `globalData`.

### 7.2 Create entry with media
1. Editor opens with optional `id` (edit), `draft=1` (restore), `date`, or `prompt` (morning/evening/gratitude/blank localized body).
2. Media capture: pick/record temp file → loading indicator → `mediaService.importTempFile` copies to unique local path.
3. Dirty edits: new pages schedule 800 ms debounce → `settingsRepo.saveDraft`; edit pages enable native unload alert once.
4. Save: validate non-empty (title/body/media), build entry with timestamp from selected date+time, `updatedAt = now`, normalized tags → `journalRepo.save` writes entries and upserts/removes mirrored mood → delete removed local media → clear draft → set `globalData.selectedDate` → navigate back.

### 7.3 Quick check-in
- Sheet mood + note → `journalRepo.create` with selected date, title from first note line (28 chars) or default, body note, moodId, intensity 3 → save triggers mood mirror → sheet closes, Home refreshes, saved toast.

### 7.4 Recycle / delete / restore / purge
- Soft delete sets `deletedAt`, mood mirror removed; entry disappears from active views.
- Restore clears `deletedAt`, bumps `updatedAt`, recreates null/current mood mirror; missing local files counted for toast.
- Delete forever or expiry: entry removed from storage; mood records removed; caller/maintenance unlinks local media files.

### 7.5 Language switch
- Welcome/Profile `setLanguage(lang)` → i18n `current` updated, `settings.language` persisted, `bus.emit('language')`; Home refreshes live, other pages re-render from `dict()` on next `onShow`.

---

## 8. Sequence Diagrams

### 8.1 Create entry with photo and save

```mermaid
sequenceDiagram
  actor U as User
  participant D as pages/diary
  participant E as pages/editor
  participant MU as utils/media-ui
  participant MS as services/media
  participant FS as Device file system
  participant SET as services/settings
  participant JR as services/journal
  participant MR as services/moods
  participant ST as WeChat storage

  U->>D: Tap + FAB
  D->>E: navigateTo /pages/editor/index?date=YYYY-MM-DD
  E->>E: onLoad init form, recorder, audio controller

  U->>E: Tap Photo
  E->>MU: pickPhotos(9)
  MU->>MU: wx.chooseMedia(images)
  MU-->>E: PickedMedia[] temp paths
  E->>E: wx.showLoading(processing)
  loop each picked file
    E->>MS: importTempFile(path, 'photo', meta)
    MS->>FS: copyFile(temp → remora-media/<id>.<ext>)
    FS-->>MS: success
    MS-->>E: MediaItem {storage:'local', path, size}
  end
  E->>E: setData media; markDirty()
  E->>SET: saveDraft(draft) after 800 ms debounce
  SET->>ST: setStorageSync remora.v1.draft

  U->>E: Tap Save
  E->>E: validate title/body/media not all empty
  E->>JR: save(entry) create/update
  JR->>ST: read + write remora.v1.entries
  JR->>MR: upsertEntryMood(entry)
  MR->>ST: write remora.v1.moods
  E->>MS: remove(removedMedia)
  E->>SET: clearDraft()
  SET->>ST: removeStorageSync remora.v1.draft
  E-->>U: toast Page saved
  E->>D: navigateBack
  D->>D: onShow refresh()
```

### 8.2 App launch: i18n, seed, session, maintenance, auth guard

```mermaid
sequenceDiagram
  participant App as app.ts
  participant I18N as i18n/index
  participant SEED as services/seed
  participant AUTH as services/auth
  participant MAINT as services/maintenance
  participant JR as services/journal
  participant MS as services/media
  participant Diary as pages/diary

  App->>I18N: initI18n()
  I18N->>I18N: read settings.language; detect system if null and persist
  App->>SEED: ensureSeeded(lang)
  alt not seeded and no entries
    SEED->>MS: ensureDemoTone() create demo-voice.wav
    SEED->>SEED: build 22 entries + mood records
    SEED->>SEED: write entries/moods, user if absent, seeded=true
  end
  App->>AUTH: ensureSession(lang)
  alt loggedOut flag true
    AUTH-->>App: null
  else no session/user
    AUTH->>AUTH: login(lang) create demo-user + session
  end
  App->>MAINT: runMaintenance()
  MAINT->>JR: purgeExpired(30)
  JR-->>MAINT: expired entries
  MAINT->>MS: remove(media) per expired entry
  App->>Diary: first page onShow
  Diary->>AUTH: currentUser / isLoggedOut checks
  alt logged out
    Diary-->>Diary: reLaunch /pages/welcome/index
  else logged in
    Diary->>Diary: refresh() active entries + cards + drafts
  end
```

### 8.3 Search with filter sheet

```mermaid
sequenceDiagram
  actor U as User
  participant S as pages/search
  participant JR as services/journal
  participant ST as WeChat storage
  participant STT as domain/stats
  participant VM as domain/view-models

  U->>S: Type query
  S->>S: setData query; debounce 220 ms
  S->>JR: listActive()
  JR->>ST: getStorageSync remora.v1.entries
  ST-->>JR: entries[]
  JR-->>S: active entries sorted createdAt desc
  S->>STT: searchEntries(entries, {query, mood, favoriteOnly, mediaTypes, from, to})
  STT-->>S: filtered entries
  S->>VM: entryCardVM(entry, lang, {showDate:true})
  VM-->>S: cards
  S-->>U: render count + diary-card list

  U->>S: Open filters, choose mood/media/favourite/dates, tap Apply
  S->>S: commit draft filters; runSearch() again
```

### 8.4 Recycle restore and startup purge

```mermaid
sequenceDiagram
  actor U as User
  participant R as pages/recycle
  participant JR as services/journal
  participant MR as services/moods
  participant MS as services/media
  participant FS as Device file system

  U->>R: Tap Restore
  R->>JR: restore(id)
  JR->>JR: clear deletedAt, bump updatedAt, save
  JR->>MR: upsertEntryMood(entry)
  R->>MS: exists(item) for each media
  alt missing files
    R-->>U: toast restored with missing count
  else all present
    R-->>U: toast restored
  end

  Note over R,FS: Delete forever / startup purge
  R->>JR: purge(id) or app.ts runMaintenance → purgeExpired(30)
  JR->>MR: removeForEntry(id)
  JR-->>R: purged entries
  R->>MS: remove(item)
  MS->>FS: unlink path/thumb under media dir
```

---

## 9. Data Model / ER Diagram

```mermaid
erDiagram
  USER_PROFILE ||--o| SESSION : "local mock session"
  SETTINGS ||--o| DRAFT : "single new-page draft"
  JOURNAL_ENTRY ||--o{ MEDIA_ITEM : "attaches"
  JOURNAL_ENTRY ||--o| MOOD_RECORD : "mirrors mood (entryId)"
  MOOD_RECORD }o--|| MOOD_ID : "uses"

  USER_PROFILE {
    string id PK "demo-user"
    string name
    number createdAt
  }
  SESSION {
    string userId FK
    number loginAt
  }
  SETTINGS {
    string language "zh-CN | en | null"
    boolean notifications
    boolean seeded
    number version "1"
  }
  DRAFT {
    string title
    string body
    string date "YYYY-MM-DD"
    string time "HH:mm"
    string moodId "optional MoodId"
    number moodIntensity "optional 1..5"
    string location "optional"
    string[] tags
    boolean favorite
    MediaItem[] media
    number updatedAt
  }
  JOURNAL_ENTRY {
    string id PK
    string title
    string body
    string date "local YYYY-MM-DD"
    number createdAt
    number updatedAt
    string moodId "optional MoodId"
    number moodIntensity "optional 1..5"
    string location "optional"
    string[] tags
    boolean favorite
    number deletedAt "optional soft-delete ts"
  }
  MEDIA_ITEM {
    string id PK
    string type "photo|video|audio|handwriting"
    string path "bundled /assets/... or local path"
    string storage "bundled | local"
    string thumbPath "optional"
    number durationMs "optional"
    number width "optional"
    number height "optional"
    number size "optional"
    string transcript "optional demo transcript"
    number createdAt
  }
  MOOD_RECORD {
    string id PK
    string moodId
    number intensity "1..5"
    string source "manual"
    string date "YYYY-MM-DD"
    number recordedAt
    string entryId "optional FK to entry"
  }
  MOOD_ID {
    string id "happy|excited|calm|grateful|neutral|tired|anxious|sad|frustrated"
    string tone
  }
```

### Storage keys (`miniprogram/src/services/keys.ts`)

| Key | Value | Owner |
|---|---|---|
| `remora.v1.entries` | `JournalEntry[]` | `journalRepo`, `seedDemo` |
| `remora.v1.moods` | `MoodRecord[]` | `moodRepo`, `seedDemo` |
| `remora.v1.settings` | `AppSettings` | `settingsRepo` |
| `remora.v1.user` | `UserProfile` | `authService`, seed |
| `remora.v1.session` | `{ userId, loginAt }` | `authService` |
| `remora.v1.loggedOut` | `boolean` | `authService` |
| `remora.v1.draft` | `JournalDraft` | `settingsRepo` |

### File layout

- Media directory: `${wx.env.USER_DATA_PATH}/remora-media/` (`MEDIA_DIR_NAME`).
- Imported files named `<media-id>.<ext>`; video thumbnails copied separately; generated `demo-voice.wav` (16 kHz 16-bit mono, 6 s synthesized tones) for seeded sample audio.
- Bundled sample assets in `miniprogram/assets/demo/` referenced by package path `/assets/demo/...` with `storage: "bundled"`.

---

## 10. Internal Service Contracts

No HTTP endpoints exist. Internal contracts mirror the service interfaces:

| Service (singleton) | Methods | Storage / output |
|---|---|---|
| `authService` | `currentUser`, `login`, `logout`, `ensureSession`, `updateName`, `isLoggedOut` | `remora.v1.user/session/loggedOut` |
| `journalRepo` | `listAll`, `listActive`, `listDeleted`, `get`, `save`, `create`, `update`, `softDelete`, `restore`, `purge`, `purgeExpired`, `datesWithEntries` | `remora.v1.entries` + triggers `moodRepo` |
| `moodRepo` | `list`, `removeForEntry`, `upsertEntryMood` | `remora.v1.moods` |
| `settingsRepo` | `get`, `update`, `setLanguage`, `getDraft`, `saveDraft`, `clearDraft` | `remora.v1.settings`, `remora.v1.draft` |
| `mediaService` | `importTempFile`, `copyToMedia`, `exists`, `remove`, `usageForEntries`, `clearAllLocalMedia`, `mediaDir`, `ensureDemoTone` | local file system + bundled assets |
| `speechService` | `transcribe(durationMs, language) → { text, mock }` | pure local demo response |
| `exportService` | `buildText(entries, language) → string` | plain text for clipboard |
| `seed` | `seedDemo`, `ensureSeeded`, `resetDemoData` | entries/moods/media/settings/user |
| `runMaintenance` | purge expired recycle entries + local media | entries + media |
| storage helpers | `readValue`, `writeValue`, `removeValue`, `storageBytes` | WeChat storage |

**Error handling model**: services throw/reject on write/copy failures (except safe read/remove wrappers); pages catch and display localized toasts/modals (`src/utils/ui.ts`). No structured remote error contract exists (no backend).

---

## 11. Authentication and Authorization Design

- **Local mock auth** (`src/services/auth.ts`): no `wx.login`, no code exchange, no token/backend.
- On launch `ensureSession(language)`: returns null when `loggedOut` flag true; otherwise returns existing user/session or `login(language)` creates `UserProfile { id: 'demo-user', name: 'Mia' | '小满', createdAt }`, writes session, clears `loggedOut`.
- `logout()` removes session and sets `loggedOut = true`; data stays. Pages guard via `currentUser()` / `isLoggedOut()` and `reLaunch('/pages/welcome/index')`.
- Single-user device model; no roles/permissions. Local storage/files can be read by anyone with device/app access.

---

## 12. State Management Approach

- **Page state**: `data` + `this.setData`; derived lists/cards recalculated in `refresh()` from repositories on `onShow` and after mutations.
- **Global state**: `App.globalData = { lang, selectedDate }` (`app.ts`); selected date written by Home date select, Editor save, Profile reset; read by Home on load.
- **Persistence as source of truth**: repositories read/write WeChat storage synchronously; no store library.
- **Event bus**: `src/utils/bus.ts` emits `language`; Home subscribes on load and unsubscribes on unload.
- **Component state**: `calendar-panel` owns `viewDate`/`expanded`/grid arrays and syncs via observers; other components are prop-driven/presentation.
- **Instance handles**: timers/recorder/audio controller/RAF stored on page instances and cleaned in `onHide`/`onUnload`/close handlers.

---

## 13. Configuration and Environment Variables

| Config | Important values | Notes |
|---|---|---|
| `project.config.json` | `compileType: miniprogram`, `miniprogramRoot: miniprogram/`, `appid: wxedd146e55d0489b3`, `libVersion: 3.18.2`, `useCompilerPlugins: ["typescript"]`, `nodeModules: false`, `urlCheck: false`, minification on | DevTools project config; swap AppID for another account |
| `project.private.config.json` | Local overrides (gitignored) | Not distributed |
| `miniprogram/app.json` | 10 pages (`pages/diary/index` first), window colors/title, `style: v2`, `lazyCodeLoading: requiredComponents`, sitemap | No tabBar/subpackages |
| Page `.json` files | `navigationBarTitleText: " "`; diary `navigationStyle: custom`; component registrations | Native title blank by current design |
| `tsconfig.json` | ES2020, CommonJS, `strict: false`, includes `miniprogram/**/*.ts` + typings | Used by DevTools/typecheck |
| `tsconfig.test.json` | Compiles tests + pure modules (i18n, models, `utils/date`, `utils/bus`, domain, `services/export.ts`) to `.test-build` | Only wx-free modules run in Node |
| `package.json` | Scripts: `assets`, `icons8`, `wordmark`, `checkin-art`, `quiet-art`, `test`, `e2e`, `e2e:media`, `e2e:persistence`, `visual`; devDeps `miniprogram-automator`, `pngjs`, `typescript` | Dev tooling only; not packaged |
| Environment variables | **None** for runtime; E2E scripts hardcode `ws://127.0.0.1:9420` and output paths; asset scripts contain local tool paths | No `.env`/secrets found |

---

## 14. Background Jobs, Queues, Cron Jobs, and Async Processing

No server, queue, cron or service worker. Client-side timers/async:

| Mechanism | Where | Behavior |
|---|---|---|
| Startup maintenance | `app.ts onLaunch` → `runMaintenance()` | Sync purge of recycle entries older than 30 days + media removal; each launch |
| Demo tone generation | `mediaService.ensureDemoTone()` | Synthesizes 6 s WAV buffer written to local FS on seed |
| Mock transcript delay | `services/speech.ts` | `setTimeout` 500 ms returns localized demo transcript |
| Draft autosave | `pages/editor/index.ts` | 800 ms debounce; also persists on unload |
| Recording timer | `pages/editor/index.ts` | 250 ms interval updating elapsed time while recording not paused |
| Search debounce | `pages/search/index.ts` | 220 ms before `runSearch()` |
| Quiet-space measure | `pages/diary/index.ts` | 60 ms + 320 ms delayed selector queries after refresh/expand |
| Quick sheet animation timers | `pages/diary/index.ts` | 600 ms opening, 240 ms close timeout; cleaned on unload |
| Quiet Corner timers | `pages/diary/index.ts` | 1 s breathing interval; canvas RAF loop (16 ms timeout fallback); 520 ms bubble respawn; cleared on close/switch/unload |

---

## 15. External Integrations and Third-Party Services

### Runtime
**None.** No network requests, cloud SDK, analytics, crash reporting, payments or remote storage. Static test rejects `wx.request`, `wx.uploadFile`, `wx.cloud`, `cloudPath`, `https?://`, and API-key-like patterns in `miniprogram/`.

### Build-time / development only
| Integration | Purpose | Files |
|---|---|---|
| Icons8 icon set | Source PNGs downloaded locally and recoloured; attribution in Profile About and `design/icons8/ATTRIBUTION.md` | `scripts/fetch-icons8.mjs` (`npm run icons8`) |
| Caveat Brush font (SIL OFL 1.1) | Build-time render of brand wordmark only | `scripts/build-wordmark.cjs` (`npm run wordmark`), `design/fonts/*` |
| Local Chrome/Edge + ffmpeg | Regenerate illustrations/icons/demo media/check-in scene/quiet sky | `scripts/generate-assets.mjs`, `build-checkin-scene.cjs`, `build-quiet-sky.cjs` |
| WeChat Developer Tools + `miniprogram-automator` | E2E UI flows, persistence/media/visual checks over `ws://127.0.0.1:9420` | `scripts/e2e.cjs`, `media-test.cjs`, `persistence.cjs`, `final-visual.cjs` |
| `typescript`, `pngjs` | Test compilation, PNG processing in asset scripts | devDependencies |

Licensing open item: confirm Icons8 license terms before commercial release; OFL requires attribution for Caveat Brush (already documented).

---

## 16. Error Handling, Logging, Monitoring, and Observability

- **Error handling**: startup blocks guarded; storage reads fallback; mutations wrapped in try/catch surfacing localized toasts; destructive flows use `confirmDanger`; media errors classified (cancel ignored / permission modal to `wx.openSetting` / generic toast); missing media rendered with placeholders; filesystem cleanup ignores absent files; maintenances logs failures.
- **Logging**: `console.error` with tags `[app]`, `[storage:read]`, `[storage:remove]`, `[maintenance]`, `[bus]`, `[editor]`, `[profile]`, `[media]`; no log levels or persistent logs.
- **Observability**: none built in — no telemetry, crash reporting, analytics or remote logs. Diagnostics via WeChat DevTools console and local test scripts.

---

## 17. Testing Strategy and Coverage Overview

### `npm test` (`scripts/run-tests.mjs`)
1. Compiles `tsconfig.test.json` (tests + pure modules).
2. Runs `tests/core.ts`: **70 passed, 0 failed** currently. Coverage:
   - Localization: identical key paths en/zh-CN, non-empty strings, no kana, language option order, system language mapping/fallback, interpolation, missing-key behavior, 9 mood ids.
   - Date/format: local date key, day arithmetic across year, Monday-first week, 42-cell month grid, localized weekday/month/full-date/time formats (12 h vs 24 h), timestamp construction, duration, bytes formatting, invalid date normalization.
   - Stats/search: deleted exclusion, date sets, media counts, search by body/title/date, filters, no false positives, mood distribution/dominant mood.
   - Moods/view models: options count/unique icons/tones, labels/tones; card stamp, thumb cap 3 + extra, mood absent, audio count/duration, untitled fallback.
   - Export: content included, deleted excluded, media types listed, Chinese output, locale code map.
3. Static project checks:
   - All JSON files parse; `app.json` declares pages and every page has `.ts/.json/.wxml/.wxss`.
   - All `usingComponents` paths resolve to four files.
   - Every referenced `/assets/...` path exists (44 at latest run); all 9 mood icons exist.
   - No network/cloud/upload/HTTPS/key patterns in `miniprogram/`; no Japanese kana.
   - WXML has no method calls and all `tr.*` keys exist in English dictionary.
   - Static translation keys in TS exist; every WXML event handler exists in corresponding page/component TS.
   - Package size under 2 MB (measured **0.77 MB** at latest run).

### E2E and visual scripts (require DevTools automation)
| Script | Purpose |
|---|---|
| `npm run e2e` (`scripts/e2e.cjs`) | Full UI flow and screenshot capture into `design/e2e/` |
| `npm run e2e:media` (`scripts/media-test.cjs`) | Local media copy, cleanup, voice/video checks |
| `npm run e2e:persistence` (`scripts/persistence.cjs`) | Language + data persistence after restart |
| `npm run visual` (`scripts/final-visual.cjs`) | Home/calendar/FAB visual checks into `design/final/` |

**Gaps / notes**: wx-dependent repositories/auth/media/seed storage logic are not unit-tested in Node (only E2E/manual); E2E scripts depend on a running local DevTools instance on port 9420 and local paths; they were not executed in this pass. Physical-device checks (recording, camera/video, native pickers) remain required.

---

## 18. Build, Run, and Deployment Architecture

### Local run
1. `npm install` for dev tooling (not required to run the Mini Program itself).
2. Open project folder in WeChat Developer Tools (`project.config.json` auto-configures root, AppID, base library 3.18.2, TypeScript plugin).
3. Press **Compile**; no separate npm build for Mini Program.
4. Optional `npm test` and `npm run e2e*`/`visual` with automation enabled (`cli.bat open` then `cli.bat auto --auto-port 9420 --trust-project` per README).
5. Optional asset regeneration: `npm run assets`, `icons8`, `wordmark`, `checkin-art`, `quiet-art`.

### Deployment
- No deployment scripts; distribution is manual via WeChat Developer Tools **Upload** under the configured AppID and WeChat review (**Inferred** standard platform process).
- No backend/infrastructure; package must stay under 2 MB and minify settings are enabled.

```mermaid
flowchart TB
  Dev["Developer machine"]
  subgraph Workspace["Repository workspace"]
    Src["miniprogram/ source"]
    Tests["npm test<br/>logic + static checks"]
    E2E["E2E scripts<br/>miniprogram-automator"]
    Assets["Asset scripts<br/>Icons8 / Chrome-Edge / ffmpeg / font"]
  end
  DevTools["WeChat Developer Tools<br/>TypeScript compile + package"]
  Review["WeChat platform upload/review (manual)"]
  Device["User WeChat client<br/>local storage + remora-media files"]

  Dev --> Src
  Dev --> Tests
  Dev --> Assets
  Assets -->|"writes vendored assets"| Src
  Src -->|"import & Compile"| DevTools
  E2E -->|"WebSocket :9420"| DevTools
  DevTools -->|"upload package (manual)"| Review
  Review -->|"release"| Device
  DevTools -.->|"preview/debug"| Device
  Device -->|"offline local data only"| Device
```

---

## 19. CI/CD Pipeline Overview

- **No CI/CD configuration** in repository (no pipeline files found).
- Manual pipeline: `npm test` (gate) → optional local E2E/visual scripts with DevTools → Compile/Upload via DevTools → WeChat review.
- Commit history uses short messages (`ui change`); no hooks/branch rules visible locally.

---

## 20. Security Considerations

| Topic | Current state | Risk / note |
|---|---|---|
| Network exposure | Zero network APIs/URLs in product source; static scan enforces | Strong local-only posture |
| Secrets | None in repo; AppID in `project.config.json` is client identifier | Never embed secrets in client |
| Authentication | Mock local user (`demo-user`); logout only sets flag and keeps data | Not a security boundary; anyone with device access can open diary |
| Encryption at rest | Plain JSON in WeChat storage + plaintext media files | Device compromise/shared device exposes data; no encryption implemented |
| Deletion | Soft delete retains local media up to 30 days; delete-forever/purge unlink local files; bundled assets never removed | Secure erase not guaranteed by file system |
| Path safety | `mediaService.remove` unlinks only `storage === 'local'` paths inside media dir | Guard prevents deleting package/arbitrary paths |
| Input handling | Trim/length caps on tags/name/title/body/search/quick note; WXML escapes text | No server-side validation needed; local storage quota limits |
| Permissions | Picker/recorder permission errors open help modal → `wx.openSetting` | Verify permission UX on real devices |
| Licensing | Icons8 + Caveat Brush attribution present | Confirm Icons8 license before commercial release |

---

## 21. Performance and Scalability Considerations

- Whole-array synchronous storage reads/writes for entries/moods/settings list operations; pages refresh on `onShow`. O(N) per mutation/refresh — suitable for hundreds of pages, scaling risk for thousands.
- No pagination in Home/Search/Recycle lists; media import blocks UI with loading mask while copying files.
- Package currently **0.77 MB** vs enforced 2 MB check; bundled demo media and icon assets dominate; no subpackages. Adding assets risks package limit.
- Rendering relies on native WXML/components; long lists render fully; Quiet Corner canvas loops are capped/cleaned.
- No caching layer/index; search scans all active entries per query (debounced 220 ms), adequate at diary scale; would need indexing for large datasets.
- Future scaling path: service interfaces isolate persistence; storage keys versioned `remora.v1.*`; no sync/conflict model implemented.

---

## 22. Known Technical Debt, Risks, and Recommended Improvements

1. **Unvalidated search date range**: inverted `from > to` returns empty results with no feedback (`src/domain/stats.ts`, `pages/search/index.ts`).
2. **No TypeScript strictness**: `strict: false`, ambient `wx: any` in `typings/index.d.ts`; platform API misuse not caught at compile time.
3. **Synchronous whole-array persistence**: `journalRepo`/`moodRepo` rewrite entire arrays per save; performance risk at scale.
4. **Notifications setting inert**: stored boolean only; UI copy admits reminders not sent yet.
5. **Demo/sample behaviors in production code**: first-launch seeds 22 sample pages and provides "Reset demo data"; speech transcript returns fixed demo text (`src/services/speech.ts`). Revisit before public release if real-user onboarding should start empty.
6. **Tooling portability**: E2E scripts hardcode `D:/Projects_Wechat/remora/...` output paths and WebSocket `ws://127.0.0.1:9420`; asset scripts assume local Chrome/Edge/ffmpeg paths.
7. **Test coverage gaps**: stateful wx-dependent services (repositories, auth, media, seed, maintenance) untested in Node; E2E scripts not wired to CI; E2E selectors/paths may need refresh against latest UI (Quiet Corner, removed screens).
8. **Large page modules**: `pages/diary/index.ts` (~680 lines) combines Home, quick check-in, Quiet Corner games and timers; `pages/editor/index.ts` (~620 lines) combines form/media/recorder/drafts. Maintainability risk.
9. **Duplicated page-local fallback strings**: `QUIET_FALLBACK`/`CLOUD_WORDS` in `pages/diary/index.ts` and `FALLBACK` in `pages/insights/index.ts` duplicate locale content outside static key validation.
10. **Navigation titles blank**: all page JSON + `setNavigationTitle()` force `" "`; key argument is ignored. Confirm product intent or restore per-page titles.
11. **Accessibility partial coverage**: aria labels/roles on many but not all controls; canvas games lack programmatic descriptions; no contrast/font-scaling checks.
12. **No backup / export beyond clipboard**: clearing storage or changing device loses data; clipboard text omits binary media.
13. **Soft-deleted media occupies storage until purge**; no UI to empty entire recycle bin at once.
14. **Design/tooling drift**: `scripts/fetch-icons8.mjs` still maps some icons no longer shipped in package; `design/icons-original` retains full old icon backup.

### Recommended improvements
- Decide whether sample seeding/reset demo and demo transcript stay for production; if not, remove or move behind debug flag and update copy/onboarding.
- Add a Node `wx` shim or extract pure logic from repositories/seed to cover storage flows with unit tests; wire `npm test` to CI.
- Validate search date range and guard empty/equal edge cases.
- Enable stricter typing progressively for `wx` usage; remove ambient `any`.
- Make E2E output paths/endpoint configurable via env/args; refresh E2E selectors for current UI.
- Decide nav title behavior and align page JSON/helper.
- Add aria labels/roles to remaining tappable elements and canvas controls; verify contrast.
- Reconsider storage layout (in-memory cache with write-through or per-entry keys) if page counts grow; add bulk recycle purge if needed.
- Confirm Icons8 commercial licensing; audit unused icon mappings in asset script.

---

## 23. Open Questions / Assumptions

### Assumptions
1. Only `miniprogram/` is compiled/deployed (`miniprogramRoot`); root scripts/tests/design/docs are non-runtime.
2. `project.config.json` AppID `wxedd146e55d0489b3` is current; replace with your own AppID for another account.
3. Current first-launch seeding and reset-demo behavior are intentional; sample content is generated relative to the launch date.
4. Tests reported were run locally in this pass (`npm test`: 70 logic assertions passed, all static checks passed, package 0.77 MB); E2E/visual scripts were not executed.

### Open Questions
1. **Sample data vs production onboarding**: Should first launch ship with 22 seeded pages and a "Reset demo data" action, or start empty for real users?
2. **Demo transcript**: Keep local fixed transcript or remove the voice-transcript action until real speech-to-text is available?
3. **Cloud sync / Remora Plus**: rows are placeholders; backend, sync/conflict policy, auth and payments are TBD.
4. **Notifications**: implement reminders (e.g., WeChat subscribe messages) or remove the preference row?
5. **Navigation titles**: blank titles are current behavior; confirm intended design.
6. **Physical-device verification**: recorder, camera/video pickers/preview, native time picker behavior and file storage limits need real-device testing.
7. **Licensing**: confirm Icons8 license for commercial release; preserve OFL attribution for Caveat Brush.
8. **Backup/export**: decide whether to add local file export/share (including media) or opt-in encrypted backup before release.

# Remora — Functional Documentation (Production)

> Related technical document: [ARCHITECTURE.md](ARCHITECTURE.md)
>
> Scope: the current repository (`d:\Projects_Wechat\remora`), verified against source, configuration and tests. Statements marked **Inferred** or **TBD** are not directly confirmable from code and are repeated in [Open Questions / Assumptions](#12-open-questions--assumptions).

---

## 1. App Overview and Purpose

**Remora** is a local-first, multimedia personal diary shipped as a **native WeChat Mini Program** (`project.config.json`, `miniprogram/app.json`, `miniprogram/app.ts`).

Core capabilities confirmed in source:

- Write dated diary pages with title, body, mood + intensity, tags, location, favourite flag and a chosen date/time (`miniprogram/pages/editor/index.*`, `miniprogram/src/models/types.ts`).
- Attach local media: photos, short videos, voice notes and hand-drawn ink sketches (`miniprogram/pages/editor/index.*`, `miniprogram/pages/handwriting/index.*`, `miniprogram/src/services/media.ts`).
- Browse pages by day/week/month on Home; view, favourite, edit and soft-delete pages on Detail (`miniprogram/pages/diary/index.*`, `miniprogram/components/calendar-panel/*`, `miniprogram/pages/detail/*`).
- Quick mood check-in sheet from Home, plus a Quiet Corner overlay with three calming mini-activities: Breathe (4-7-8), Ripple Zen and Cloud Drift (`miniprogram/pages/diary/index.ts`, `pages/diary/index.wxml`).
- Weekly/monthly Insights with entry bars, dominant mood, recap counts and favourite pages (`miniprogram/pages/insights/*`).
- Offline search with mood/media/favourite/date-range filters (`miniprogram/pages/search/*`).
- 30-day recycle bin with restore and permanent deletion; automatic purge at launch (`miniprogram/pages/recycle/*`, `miniprogram/src/services/journal.ts`, `miniprogram/src/services/maintenance.ts`).
- Profile & settings: display name, language, local notification preference, storage usage, clipboard text export, demo data reset, privacy page, logout (`miniprogram/pages/profile/*`, `miniprogram/pages/privacy/*`).
- Simplified Chinese (`zh-CN`) and English (`en`) with first-launch system detection and manual switching (`miniprogram/src/i18n/*`).

Privacy posture:

- **Offline by design** — no `wx.request`, `wx.uploadFile`, `wx.cloud` or external URLs exist in product source; `scripts/run-tests.mjs` fails the build if these patterns appear.
- Diary JSON lives in WeChat local storage (`remora.v1.*` keys, `miniprogram/src/services/keys.ts`).
- Media files are copied into persistent local storage at `${wx.env.USER_DATA_PATH}/remora-media/` (`miniprogram/src/services/media.ts`).
- First launch seeds 22 sample pages (20 active, 2 recycled) so the app is populated out of the box (`miniprogram/src/services/seed.ts`). Users can reset to these demo pages from Profile.

---

## 2. Target Users / Personas

No formal research data exists in the repository. Personas below are **Inferred** from feature design and UI copy (`miniprogram/src/i18n/locales/en.ts`, `zh-CN.ts`):

| Persona | Inferred need | Evidence |
|---|---|---|
| Privacy-conscious diarist | Keep thoughts, photos and voice notes on device without accounts or cloud | Welcome copy ("No account is needed. Nothing is uploaded."), Privacy page, local-only architecture |
| Bilingual WeChat user | Use the UI in Simplified Chinese or English | Language toggle on Welcome/Profile, two complete dictionaries |
| Multimedia journaler | Capture everyday moments with photos, video, voice and sketches | Editor media actions, Detail media views, Handwriting canvas |
| Productivity / self-care user | Lightweight mood check-ins, calm break activities, weekly/monthly overview | Quick check-in, Quiet Corner games, Insights, Insights mood summary |

---

## 3. User Roles and Permissions

| Role | Description | Permissions | Evidence |
|---|---|---|---|
| Logged-out visitor | No active local session (`loggedOut = true` or no user) | Welcome page only; can switch language; tapping **Open my diary** creates/logs in the local profile. Other pages redirect to Welcome. | `pages/welcome/index.ts`, route guards in page `onLoad`/`onShow`, `src/services/auth.ts` |
| Local diary user | Auto-provisioned local profile (`id: "demo-user"`, default name `Mia` / `小满`) | Full access to Home, Editor, Detail, Insights, Search, Recycle, Profile, Privacy, Handwriting | `src/services/auth.ts`, `src/services/seed.ts` |

- Single-user, no accounts, no sharing, no admin roles, no server-side authorization.
- `authService.login(language)` creates/uses the local profile, writes `remora.v1.session` and clears `loggedOut` (`src/services/auth.ts`).
- `authService.logout()` removes `remora.v1.session` and sets `loggedOut = true`; **diary data remains on device**.

---

## 4. Feature Inventory

Status legend: **Implemented** = wired to UI and checked by static/unit tests; **Implemented (local/demo)** = functional but backed by fixed local data/placeholder; **Planned** = labelled as future in UI only.

| # | Feature | Status | Primary code |
|---|---|---|---|
| 1 | Welcome screen, language toggle, local login | Implemented | `pages/welcome/*`, `src/services/auth.ts` |
| 2 | Home header (greeting, avatar initial), week strip + expandable month calendar | Implemented | `pages/diary/*`, `components/calendar-panel/*` |
| 3 | Day timeline of diary cards (mood chip, thumbnails, media chips, tags) | Implemented | `pages/diary/*`, `components/diary-card/*`, `src/domain/view-models.ts` |
| 4 | Draft banner (continue/discard unfinished page) | Implemented | `pages/diary/index.ts`, `pages/editor/index.ts` |
| 5 | Quiet-space filler illustration measured from leftover screen space | Implemented | `pages/diary/index.ts` (`measureQuietSpace`) |
| 6 | Quick check-in sheet from Home (mood + optional note → dated page) | Implemented | `pages/diary/index.ts` (`openQuickCheckin`, `submitQuickCheckin`) |
| 7 | Quiet Corner overlay: Breathe (4-7-8), Ripple Zen, Cloud Drift | Implemented | `pages/diary/index.ts` (`openQuietCorner`, `startBreathe`, `initRipple`, `initCloud`) |
| 8 | Floating controls: Quiet Corner button, Insights pill, add-entry FAB, Home FAB | Implemented | `pages/diary/index.wxml`, `components/home-fab/*` |
| 9 | Create/edit page: title, body, date/time, favourite, location, tags, mood + intensity | Implemented | `pages/editor/index.*`, `components/mood-selector/*` |
| 10 | Photo attachment (multi-select up to 9 per pick) | Implemented | `pages/editor/index.ts`, `src/utils/media-ui.ts` |
| 11 | Video attachment (one at a time; max 50 MB; picker duration ≤ 15 s) | Implemented | `pages/editor/index.ts`, `src/utils/media-ui.ts` |
| 12 | Voice note recording (≤ 60 s, mp3, 16 kHz mono; pause/resume/cancel; local playback) | Implemented | `pages/editor/index.ts`, `src/utils/audio.ts` |
| 13 | Voice transcript button (adds localized demo transcript to media and body) | Implemented (local/demo) | `pages/editor/index.ts`, `src/services/speech.ts` |
| 14 | Handwriting canvas (5 ink colours, undo, clear, save PNG to page) | Implemented | `pages/handwriting/*`, `pages/editor/index.ts` |
| 15 | Draft autosave for new pages (800 ms debounce; restore on next visit) | Implemented | `pages/editor/index.ts`, `src/services/settings.ts` |
| 16 | Edit-mode unsaved-leave alert (`wx.enableAlertBeforeUnload`) | Implemented | `pages/editor/index.ts` |
| 17 | Page Detail view: date/time, mood, title, place, tags, body, photos/videos/voice, missing-file state | Implemented | `pages/detail/*` |
| 18 | Detail actions: favourite toggle, edit link, move to recycle bin | Implemented | `pages/detail/index.ts` |
| 19 | Insights: week/month granularity, prev/next navigation, month picker, entry bars + peak summary | Implemented | `pages/insights/index.*`, `src/domain/stats.ts` |
| 20 | Insights mood summary: most-felt mood, percentage, spread bar, mood chips | Implemented | `pages/insights/index.ts` |
| 21 | Insights recap counts + recent favourite pages (up to 6) | Implemented | `pages/insights/index.ts` |
| 22 | Search: debounced text search (title/body/tags/date) + filter sheet (mood, media type, favourites, date range) | Implemented | `pages/search/*`, `src/domain/stats.ts` |
| 23 | Recycle bin: list, restore, delete forever, missing-media notice | Implemented | `pages/recycle/*`, `src/services/journal.ts` |
| 24 | 30-day recycle auto-purge + local media cleanup at app launch | Implemented | `src/services/maintenance.ts`, `src/services/journal.ts` |
| 25 | Profile: avatar/name edit, stats, language picker, notifications switch, storage usage | Implemented | `pages/profile/*`, `src/services/auth.ts`, `src/services/settings.ts` |
| 26 | Export all active pages as plain text to clipboard | Implemented | `pages/profile/index.ts`, `src/services/export.ts` |
| 27 | Demo/sample data seeding & Reset demo data | Implemented | `src/services/seed.ts`, `pages/profile/index.ts` |
| 28 | Privacy page: local storage explanation, permissions, screenshots, storage usage, open WeChat settings | Implemented | `pages/privacy/*` |
| 29 | Localization (zh-CN / en): system detection, manual switch, persistence | Implemented | `src/i18n/*` |
| 30 | Cloud sync | Planned (UI placeholder only) | `pages/profile/index.wxml` (`comingSoon`) |
| 31 | Remora Plus / premium | Planned (UI placeholder only) | `pages/profile/index.wxml` (`comingSoon`) |

---

## 5. Core User Flows and Use Cases

### 5.1 App launch → Welcome → Home
1. `app.ts onLaunch` runs `initI18n()` (detects system language on first run), `ensureSeeded(language)` (writes 22 sample pages + mood records + demo voice WAV if not seeded and no pages exist), `authService.ensureSession(language)` (auto-creates local profile unless logged out), then `runMaintenance()`.
2. First page is `pages/diary/index`; if logged out, it `reLaunch`es to `/pages/welcome/index`.
3. Welcome shows brand wordmark, illustration, three value points, **Open my diary** button, and language selector (`简体中文` / `English`). Enter calls `authService.login()` and `reLaunch`es to Home.

### 5.2 Home: browse day, open or create pages
- Header shows greeting + user initial, and week subtitle (count of pages logged this week).
- Calendar panel: Monday-first week strip with selected day + entry dots; **See all** expands a 42-cell month grid with Today, prev/next and **Back to the week**. Swiping the week strip moves ±7 days; tapping a date emits `select` and refreshes the list.
- Selected day shows `diary-card` items (newest `createdAt` first). Each card shows stamp time, favourite heart, title, preview, up to 3 visual thumbnails (+ extra count), mood pill, media counts/audio duration, up to 3 tags, and one of six palette tones derived from entry id.
- Empty selected day shows the yellow check-in card with animated sun scene and "No entries logged yet today" note. When leftover blank space is large, a quiet-sky illustration + note fills the remaining height.
- Draft banner appears if a new-page draft exists; tapping opens editor with `?draft=1`; discard button confirms and clears draft.
- Floating controls: Quiet Corner button (calm activities), Insights pill (`/pages/insights/index`), yellow `+` FAB (`/pages/editor/index?date=…`), avatar opens Profile (`reLaunch`).

### 5.3 Quick check-in
- Tapping the check-in card or timeline sun opens bottom sheet: 9 mood faces, optional note (max 200 chars), **Save check-in**.
- Saving creates an entry dated to the selected day: title = first line of note (max 28 chars) or localized `Quick check-in`; body = trimmed note; moodId chosen; intensity 3; no media/tags.
- Save button has disabled styling until a mood is picked; handler ignores taps while saving/without mood. Success closes sheet, refreshes Home, toasts "Check-in saved". Storage failure toasts storage error and keeps sheet open.

### 5.4 Quiet Corner activities
- Overlay sheet from Home's Quiet Corner FAB with a three-card menu:
  - **Breathe (4-7-8)**: looping phases inhale 4 s → hold 7 s → exhale 8 s with count, cue and tip; all localized (with built-in fallback copy).
  - **Ripple Zen**: 2D canvas pond; tapping creates expanding animated ripples (animation capped at 14 ripples, ~1.9 s life); counter increments; "Still water" clears ripples/counter.
  - **Cloud Drift**: five floating worry-word bubbles (language-specific list); tap dissolves a bubble, increments released counter, and respawns a new bubble with the next word after 520 ms.
- Closing overlay or switching views stops all intervals, timeouts and `requestAnimationFrame` loops.

### 5.5 Create / edit a page
1. Open from Home `+` (`?date=`) or draft banner (`?draft=1`) or Detail edit button (`?id=`).
2. Fields:
   - Date picker (defaults to selected day) and Time picker (defaults to current time).
   - Favourite toggle.
   - Title input (max 60 chars) and body textarea (max 10,000 chars).
   - Mood selector (9 options) with clear link; intensity slider 1–5 appears when a mood is chosen.
   - Media actions: Photo, Video, Voice, Handwrite.
   - Tags: input trimmed, leading `#` stripped, max 20 chars, de-duplicated; remove via chip close.
   - Place input.
   - Save button.
3. Media handling:
   - **Photo**: picker returns up to 9 files per invocation; each temp file copied into `${USER_DATA_PATH}/remora-media/` with a generated id; copy failures toast per file and continue; multiple batches allowed.
   - **Video**: one file per invocation; rejected if > 50 MB (`MAX_VIDEO_BYTES`); optional thumbnail copied; saved metadata includes duration/dimensions.
   - **Voice**: `wx.getRecorderManager` starts mp3 16 kHz mono recording with a 60 s cap; live timer updates every 250 ms (paused while paused); stop imports temp file; cancel discards; recorder errors/picker errors classified (cancel ignored, permission opens help modal → `wx.openSetting`, other toast). Existing audio rows can play/pause (shared `InnerAudioContext`), be removed, or get a **Mock transcript** appended as media `transcript` and to the body (labelled demo in UI).
   - **Handwrite**: opens `/pages/handwriting/index`; saved 2× PNG temp path returned via event channel and copied locally.
   - **Remove media** asks confirmation; actual disk deletion occurs after the page is saved successfully.
4. Draft behavior (new pages only): debounced 800 ms save of title/body/date/time/mood/tags/location/favourite/media to `remora.v1.draft`; shown "Draft saved locally"; unload persists draft if dirty; save/discard clears draft.
5. Save validation: title + body + media all empty → toast `editor.emptyWarning`; otherwise builds `JournalEntry`, saves through `journalRepo.save` (which mirrors mood records), deletes removed media, updates `app.globalData.selectedDate`, toasts "Page saved", navigates back.
6. Edit mode: loads existing active entry; enables native leave confirmation when dirty; preserves original `id` and creation date/time chosen by user; save bumps `updatedAt`.

### 5.6 View / edit / delete a page
- Detail loads `?id=`: missing/deleted entry → generic error toast and navigate back; missing id → back after 200 ms.
- Shows date, time, favourite/edit/delete icon buttons, mood chip, title (or "Untitled page"), location, tags, body card, Moments section with photo/handwriting grid (tap previews existing images via `wx.previewImage`), videos (`<video controls>`), audio rows (play/pause; transcript shown when present), and local-only footer note.
- Missing local files render an image-off placeholder with "This file is no longer on the device"; audio/video tiles are non-interactive when missing.
- Favourite toggles immediately and persists. Delete confirms, soft-deletes (`deletedAt = now`), removes mirrored mood record, toasts, navigates back.

### 5.7 Insights
- Top bar: month title is a month picker in month mode (`mode="date" fields="month"`, range 2020-01…2035-12); week mode shows date-range title. Prev/next arrows shift by 7 days (week) or 1 month. Segmented toggle switches Weekly/Monthly.
- Bar chart: 7 day bars in week mode or 4 week-group bars in month mode, heights scaled to max; peak bar is preselected; tapping a bar updates the summary line ("{day} · {range}: {count} entries, mostly {mood}") and peak label.
- Mood card: dominant mood with icon/tone and percentage; proportional spread bar; up to 5 mood chips with counts; fallback text when no moods in period.
- Recap card: pages, photos (photo + handwriting), favourites for period; repeated dominant mood if any.
- Favourites list: up to 6 favourites from the period sorted newest first; tapping opens Detail.
- Empty state when no active entries exist at all, with "Write a page" action to editor.

### 5.8 Search
- Input (max 80 chars) triggers debounced (220 ms) search; clear button resets query.
- Search matches active entries case-insensitively over title, body, tags and date key; sorted newest first.
- Filter sheet: mood grid (with "All"), media type chips (photo/video/audio/handwriting), favourites-only switch, from/to date pickers with per-field clear, Reset and Apply. Draft filter changes only take effect on Apply; closing sheet discards drafts.
- Active filter count badge and summary line; tapping Reset all clears committed filters and re-runs. Empty result state offers Reset filters.

### 5.9 Recycle bin
- Shows note "Deleted pages stay here for 30 days…", count label, and cards with title, preview, deleted date, thumbnail, media count, Restore and Delete forever actions.
- Restore clears `deletedAt`, bumps `updatedAt`, recreates mirrored mood record; if any local media is missing, shows "Restored — N media files missing" toast; else "Restored".
- Delete forever confirms, purges entry + mood records, deletes local media files, toasts.
- At every app launch, entries deleted > 30 days are purged and their local media removed (`runMaintenance`). Empty state has "Back to the diary".

### 5.10 Profile, privacy, export, reset
- **Profile** (opened from Home avatar): avatar/initial + name edit modal (trimmed, max 24 chars, empty ignored); stat tiles for active pages, moments (photo + handwriting count), favourites; Preferences (Language action sheet, Daily reminder switch); Storage bar (media vs metadata bytes, total); links to Privacy & local storage, Recycle bin, Search pages; Data actions (Copy all pages as text, Reset demo data); Later rows (Cloud sync, Remora Plus) showing "Coming later" toast; About card with version `1.0.0` and Icons8 credit; Log out button; floating Home button.
- Language sheet has exactly `简体中文`, `English`; switching updates app language immediately and persists in settings. Notification switch persists boolean locally only (hint says reminders are not sent yet).
- Storage usage: media bytes computed from unique local paths under media dir referenced by all entries (including recycled); metadata bytes from `wx.getStorageInfoSync().currentSize * 1024`; formatted B/KB/MB/GB.
- Export: requires ≥1 active page else toast; builds plain text snapshot (header date, newest-first pages with date/time, title, body, mood, place, tags, media type names, separator), copies via `wx.setClipboardData`.
- Reset demo data: confirms, clears media dir, removes entries/moods/draft storage, marks unseeded, re-seeds sample data; keeps language/notification settings and existing user name; resets selected date to today; toasts.
- Logout: confirms, removes session, sets logged out, returns to Welcome; diary data retained.
- **Privacy** page: shows hero lock/intro, cards for "Your device, your copies", "Camera, album & microphone" (with Open WeChat settings button calling `wx.openSetting`), "A private screen", "Cloud features are not here yet"; storage card with media and metadata bytes; local-only note.

### 5.11 Handwriting
- Canvas page with paper lines/margin; 5 colour swatches; touch draw (4 px round stroke, min 0.8 px movement filter); Undo pops last stroke; Clear confirms then wipes; Add to page disabled/blocked when no ink; exports 2× PNG via `wx.canvasToTempFilePath`, emits `saved` event to opener and navigates back.

---

## 6. Screen / Route Map and Key UI Components

Pages registered in `miniprogram/app.json` (first page `pages/diary/index`). All page `.json` files set `navigationBarTitleText: " "` and `setNavigationTitle()` in `src/i18n/index.ts` always sets native title to `" "` (navigation bar title is intentionally blank in current build; Home additionally uses `navigationStyle: "custom"`).

```mermaid
flowchart TD
  W["welcome"] -->|Enter / login| D["diary (Home)"]
  W -.->|logged-out guard| W
  D -->|avatar| P["profile"]
  D -->|Insights pill| I["insights"]
  D -->|Add FAB| E["editor"]
  D -->|tap card| T["detail"]
  D -->|draft banner| E
  D -->|Calendar| D
  D -->|Quick check-in / Quiet Corner| D
  E -->|Save / back| D
  E -->|Handwrite| H["handwriting"]
  E -->|edit from detail ?id| E
  T -->|edit button| E
  P -->|Privacy row| V["privacy"]
  P -->|Recycle row| R["recycle"]
  P -->|Search row| S["search"]
  P -->|avatar| P
  I -->|favourite row| T
  I -->|Write a page| E
  S -->|result card| T
  R -->|restore / delete forever| R
  T -->|delete| D
  P -->|Log out| W
```

| Route | Files | Opened via | Purpose |
|---|---|---|---|
| `pages/diary/index` | `miniprogram/pages/diary/*` | App launch; `reLaunch` from Welcome/Profile/back fallbacks | Home: calendar, day cards, drafts, quick check-in, Quiet Corner overlay, floating controls |
| `pages/welcome/index` | `miniprogram/pages/welcome/*` | `reLaunch` when logged out | Landing, language toggle, login |
| `pages/editor/index` | `miniprogram/pages/editor/*` | `navigateTo` from Home FAB, Detail edit, Insights empty action, draft banner | Create/edit page, media capture, mock transcript, drafts |
| `pages/detail/index` | `miniprogram/pages/detail/*` | `navigateTo` from Home/Insights/Search | Read-only page view + favourite/edit/delete |
| `pages/insights/index` | `miniprogram/pages/insights/*` | `navigateTo` from Home Insights pill | Weekly/monthly statistics, mood summary, favourites |
| `pages/profile/index` | `miniprogram/pages/profile/*` | `reLaunch` from Home avatar | User name, settings, storage, export, reset, logout, about |
| `pages/search/index` | `miniprogram/pages/search/*` | `navigateTo` from Profile | Search + filter sheet |
| `pages/recycle/index` | `miniprogram/pages/recycle/*` | `navigateTo` from Profile | Deleted pages restore/delete forever |
| `pages/handwriting/index` | `miniprogram/pages/handwriting/*` | `navigateTo` from Editor | Ink sketch canvas |
| `pages/privacy/index` | `miniprogram/pages/privacy/*` | `navigateTo` from Profile | Privacy explanations, storage usage, open settings |

### Reusable components (`miniprogram/components/`)

| Component | Used by | Responsibility |
|---|---|---|
| `calendar-panel` | Diary | Week strip + expandable 42-cell month view; swipe/prev/next/today; emits `select` and `expand` |
| `diary-card` | Diary, Search | Renders `EntryCardVM`; emits `open` with entry id |
| `mood-selector` | Editor | 3×3 grid of nine moods; emits `change` `{id}` |
| `empty-state` | Insights, Search, Recycle | Illustration + title/body + optional action; emits `action` |
| `home-fab` | Profile | Floating Home button; `wx.reLaunch('/pages/diary/index')` |

---

## 7. Feature-by-Feature Behavior and Acceptance Criteria

### 7.1 Welcome / Local Login
- **Acceptance**: First run picks mapped system language (`zh*` → `zh-CN`, `en*` → `en`, otherwise `zh-CN`) and persists it; language toggle re-renders copy immediately; Enter creates session and lands on Home; logged-out users on other pages are redirected to Welcome.

### 7.2 Home / Calendar / Timeline
- **Acceptance**: Calendar selects date (and calls page refresh); entry dots appear only for dates with active pages; entries of selected day render newest first with VM fields (palette 0–5, thumbs max 3, extra count, mood pill, media chips, tags max 3, title fallback); draft banner actions work; quiet-space panel shows only when measured available height ≥ threshold.
- **Edges**: date/time labels localized (English 12-hour, Chinese 24-hour); month grid always 42 Monday-first cells; calendar state survives selection via `viewDate`.

### 7.3 Quick Check-in / Quiet Corner
- **Acceptance**: mood required to save; saved entry appears in selected day and updates weekly count; games run only while overlay open; timers/RAF cleared on close/menu switch/unload; Cloud bubbles reuse localized word list; Ripple capped at 14.

### 7.4 Editor / Media / Drafts
- **Acceptance**: Empty save blocked; title/body maxima enforced by input attributes; tags normalized; mood intensity stored only with mood; date/time change recomputes `createdAt` on save; removed media deleted from disk only after successful save; drafts autosave/restore/clear; edit leave alert enabled only in edit mode once dirty; audio playback toggles per item; missing media in draft filtered on restore (`mediaService.exists`).
- **Edges**: picker cancel ignored; permission denial opens settings modal; each failed file copy toasts but doesn't abort the batch; video size check before copy; recorder unavailable/error handled with localized toasts.

### 7.5 Detail
- **Acceptance**: Missing/deleted entry returns back; favourite persists; delete soft-deletes and navigates back; photo preview receives only existing visual media; audio playback error toasts and clears playing id; missing files show placeholder.

### 7.6 Insights
- **Acceptance**: Week and month modes compute correct ranges; zero-count bars have no fill; selected bar summary updates; no-mood period message shows when absent; favourites limited to 6; empty state when no entries at all.
- **Edges**: month picker anchors date to `YYYY-MM-01`; week grouping in month mode splits days 1–7, 8–14, 15–21, 22–end; end date range same-month formatting differs by locale.

### 7.7 Search
- **Acceptance**: Empty query/no filters shows all active pages; queries match title/body/tags/date; filters combine with AND except media selection within itself (OR across selected types); from/to inclusive; filters not committed until Apply; Reset all restores full list.
- **Edges**: debounce timer cleared on unload; inverted date range yields empty list (no validation warning).

### 7.8 Recycle / Maintenance
- **Acceptance**: Soft delete excludes entry from all active views and removes its mood mirror; restore re-adds mirror and reports missing media; delete forever removes entry, mood mirror and local media files (bundled assets untouched, paths restricted to media dir); startup purge removes entries older than 30 days and their local media; errors logged without blocking launch.

### 7.9 Profile / Privacy / Export / Reset
- **Acceptance**: Name trimmed to 24 chars and persisted; language change persists and updates all pages on next render; notification switch persists; storage bar percentages sum to 100 when total > 0; export clipboard requires active pages; reset restores sample data and clears local media/draft; logout returns to Welcome without deleting data; privacy open-settings failures toast.
- **Edges**: storage usage ignores missing files and bundled assets; reset keeps existing user name (seed only writes user if absent); version string `1.0.0`.

### 7.10 Handwriting
- **Acceptance**: Undo/Clear update canvas and `hasInk`; save blocked with toast when empty; saved PNG enters editor draft/media list with `type: "handwriting"`.

---

## 8. API Interactions per Feature

No external HTTP APIs or backend endpoints exist. All interactions are local service calls and WeChat platform APIs.

| Feature | Internal modules | WeChat platform APIs |
|---|---|---|
| Startup | `initI18n`, `ensureSeeded`, `authService.ensureSession`, `runMaintenance`, `mediaService.ensureDemoTone` | Storage sync APIs, file system manager |
| Welcome/Auth | `authService`, `i18n` | `wx.reLaunch`, `wx.setNavigationBarTitle` |
| Home/Calendar | `journalRepo`, stats helpers, `entryCardVM`, `settingsRepo.getDraft`, `authService`, `bus` | Storage, `wx.getWindowInfo`/`getSystemInfoSync`, `wx.getMenuButtonBoundingClientRect`, navigation, `wx.vibrateShort` |
| Quick check-in | `journalRepo.create` → `moodRepo.upsertEntryMood` | Storage, toast |
| Quiet Corner | Page-local state/timers, `Canvas 2D` | Canvas context, animation frame, touch events |
| Editor | `journalRepo`, `mediaService`, `settingsRepo`, `speechService`, `createAudioController`, `moodOptions` | `wx.chooseMedia`/`chooseImage`/`chooseVideo`, recorder manager, inner audio context, `wx.enableAlertBeforeUnload`, `wx.showLoading`, preview APIs, vibration |
| Handwriting | Event channel to editor | `wx.createSelectorQuery`, canvas context, `wx.canvasToTempFilePath` |
| Detail | `journalRepo`, `mediaService.exists`, `createAudioController` | `wx.previewImage`, `<video>`, `InnerAudioContext` |
| Insights | `journalRepo.listActive`, `moodRepo.list`, stats helpers | Storage |
| Search | `journalRepo.listActive`, `searchEntries`, `entryCardVM` | Storage |
| Recycle | `journalRepo.listDeleted/restore/purge`, `mediaService.exists/remove` | Storage, file system |
| Profile / Privacy / Export / Reset | `authService`, `settingsRepo`, `exportService`, `journalRepo`, `mediaService.usageForEntries/clearAllLocalMedia`, `resetDemoData`, `storageBytes` | Clipboard, action sheet, modal, picker, `wx.openSetting`, storage info |

Internal contracts: [ARCHITECTURE.md §10](ARCHITECTURE.md#10-internal-service-contracts).

---

## 9. Edge Cases, Validation Rules and Error States

| Area | Rule / edge | Handling | Evidence |
|---|---|---|---|
| Empty page save | Title, body, media all empty | Toast `editor.emptyWarning`, no save | `pages/editor/index.ts` |
| Max lengths | Title 60, body 10000, tags 20, name 24, search 80, quick note 200 | WXML `maxlength` + JS trim/slice | editor/search/profile/diary |
| Tags | Trim, strip `#`, unique, non-empty | Enforced in `addTag` and save | `pages/editor/index.ts` |
| Mood intensity | Clamp 1–5 when mirroring/check-ins | `Math.max(1, Math.min(5, …))` | `src/services/moods.ts` |
| Video size | > 50 MB | Toast `editor.videoTooLarge` | `pages/editor/index.ts` |
| Recorder missing/error | Device lacks manager or error | `editor.noRecorder` / media error handler | `pages/editor/index.ts` |
| Permission denial | Picker/recorder auth error | Modal → `wx.openSetting` | `src/utils/ui.ts` |
| Picker cancel | User cancels | Ignored silently | `src/utils/ui.ts` |
| Copy failure | File copy fails | Toast `editor.copyFailed`; batch continues | `pages/editor/index.ts` |
| Missing media | Local file gone | `mediaService.exists` false; placeholder in detail/editor; restore reports missing count | `pages/detail/*`, `pages/editor/index.ts`, `pages/recycle/index.ts` |
| Storage read failure | `getStorageSync` throws | Fallback value returned, logs `[storage:read]` | `src/services/storage.ts` |
| Storage write failure | Write throws | Pages catch → toast `errors.storageFailed` (where action persists) | pages |
| Missing/deleted entry | Detail/editor open invalid id | Toast/navigate back; detail missing id backs after 200 ms | `pages/detail/index.ts`, `pages/editor/index.ts` |
| Export empty | No active entries | Toast `profile.exportEmpty` | `pages/profile/index.ts` |
| Startup task failure | i18n/seed/session fails | Logged; app continues | `miniprogram/app.ts`, `src/services/maintenance.ts` |
| Missing i18n key | Key not found | Returns key string | `src/i18n/translate.ts` |
| System language | Unsupported language | Falls back to `zh-CN`; no Japanese support | `src/i18n/translate.ts` |
| Invalid date key | Malformed/invalid date | `parseKey` falls back to now; JS Date normalizes invalid days | `src/utils/date.ts` |
| Soft delete retention | 30 days | `RECYCLE_RETENTION_DAYS = 30`; purge at launch | `src/services/keys.ts`, `journal.ts`, `maintenance.ts` |
| Double save / send | Rapid taps | `saving` / `quickSaving` guards | editor/diary |
| Search date range | `from > to` | Not validated; returns zero results | `src/domain/stats.ts` |
| Notifications toggle | Persisted only | UI hint states reminders not sent yet | `pages/profile/index.ts`, locales |
| Reset demo | Clears media dir and diary data | Keeps language/notifications; user name kept if existing | `src/services/seed.ts` |

---

## 10. Non-Functional Requirements

### Performance
- Native Mini Program; `lazyCodeLoading: "requiredComponents"` (`miniprogram/app.json`); no runtime npm dependencies (`nodeModules: false`).
- Package budget enforced by test `< 2 MB`; measured **0.77 MB** at last run.
- Debounces: search 220 ms, draft autosave 800 ms, quiet-space re-measure timers (60/320 ms); mock transcript delay 500 ms.
- Synchronous whole-array storage reads/writes; in-memory filtering on each page refresh — fine for typical diary sizes, scaling risk documented in architecture.

### Security & Privacy
- No network/upload/cloud/external URL in product source — verified by static test patterns.
- Media removal restricted to `storage: 'local'` paths inside the media directory (`src/services/media.ts`).
- No secrets in repository; test AppID is a client identifier in `project.config.json`.
- Local mock auth is not a security boundary; local storage/files are not encrypted; device access grants data access. Logout keeps data. Soft delete retains media until purge/delete-forever.

### Accessibility
- Interactive views include `aria-role="button"` and aria-labels on key icon-only controls (detail actions, avatar, calendar controls, FABs, search filters, sheet controls).
- Mood meaning uses icon + text label + tone colour.
- `user-select` on detail body, privacy/credit text and read-only content where useful; haptic feedback on mood/favourite/check-in actions.
- **Gaps**: some tappable views/canvas games lack labels/roles; no dynamic font scaling or automated contrast checks.

### Localization
- Two complete locales (`en`, `zh-CN`) with identical key paths checked by tests; no kana/Japanese strings.
- System detection via `wx.getAppBaseInfo().language` with fallback to `wx.getSystemInfoSync().language`, then `zh-CN`.
- Manual switching stored in settings; `bus.emit('language')` refreshes Home immediately; other pages refresh on `onShow`.
- English time is 12-hour, Chinese 24-hour; native pickers follow platform locale; Monday-first weeks; localized dates/months/weekdays/durations/bytes.
- Some page-local fallback copy exists for Quiet Corner and Insights (`QUIET_FALLBACK`, `CLOUD_WORDS`, `FALLBACK`).

### Reliability
- Idempotent seeding via `settings.seeded` and existing entries check.
- Draft autosave protects new pages; edit leave alert where supported.
- Soft delete + 30-day recycle + startup purge; missing media degrades gracefully; startup tasks isolated with try/catch.
- Known platform caveats: recorder/camera/video preview require physical-device verification; storage cleared or device change loses data (no backup).

---

## 11. Feature Dependencies

```mermaid
flowchart LR
  Welcome --> Diary
  Diary --> Calendar[Calendar panel]
  Diary --> QuickCheckin[Quick check-in]
  Diary --> QuietCorner[Quiet Corner games]
  Diary --> DraftBanner[Draft banner]
  Diary --> Editor
  Diary --> Detail
  Diary --> Insights
  Diary --> Profile
  Editor --> Handwriting
  Editor --> Media[(Local media dir)]
  Editor --> DraftStore[(Draft key)]
  Editor --> Transcript[Local demo transcript]
  Detail --> Media
  Insights --> Entries[(Entries)]
  Insights --> Moods[(Mood records)]
  Search --> Entries
  Recycle --> Entries
  Recycle --> Media
  Profile --> Recycle
  Profile --> Search
  Profile --> Privacy
  Profile --> Export
  Profile --> Reset[Reset demo / seed]
  Profile --> Settings[(Settings)]
  I18n --> Settings
  Seed[First-launch seed] --> Entries
  Seed --> Moods
  Seed --> Media
  Maintenance[Startup maintenance] --> Entries
  Maintenance --> Media
  Entries --> MoodMirror[Mirrored mood records]
  I18n -.labels.-> Diary
  I18n -.labels.-> Editor
  I18n -.labels.-> Detail
  I18n -.labels.-> Insights
  I18n -.labels.-> Search
  I18n -.labels.-> Recycle
  I18n -.labels.-> Profile
  I18n -.labels.-> Privacy
```

- Entry save/delete/restore/purge automatically maintains mood records (`mood-<entryId>`), which Insights uses alongside seeded extra check-ins.
- Detail/editor/Insights depend on `mediaService.exists` and local files under `USER_DATA_PATH/remora-media`.
- Profile storage stats depend on all entries including recycled ones; reset depends on bundled demo assets and generated WAV tone.
- Language switching affects all pages on next refresh; Home also updates live through `bus`.

---

## 12. Open Questions / Assumptions

### Assumptions
1. Repository path `d:\Projects_Wechat\remora` is authoritative; only `miniprogram/` ships in the Mini Program package (`project.config.json` `miniprogramRoot`).
2. `project.config.json` AppID `wxedd146e55d0489b3` is active for this project; replace for another WeChat account.
3. Demo seeding on first launch and "Reset demo data" are intentional product behaviors (still present in current code).
4. Speech-to-text is a local demo transcript feature in this version, labelled as demo in UI.

### Open Questions / TBD
1. **Cloud sync / Remora Plus**: rows are "Coming later" placeholders only; roadmap, backend and payment architecture are TBD.
2. **Notification preference**: persisted locally but no reminders are sent; planned implementation (e.g., WeChat subscribe messages) TBD.
3. **Physical-device validation**: voice recording, camera/album picking, video capture/preview and native time-picker 12/24-hour display need real-device verification (simulator limitations).
4. **Licensing**: confirm Icons8 license for commercial release and comply with Caveat Brush OFL attribution.
5. **Data portability**: only clipboard text export exists; no file/share backup or sync. Confirm whether future opt-in backup/export is required before public release.
6. **Inverted search date range**: currently unvalidated; consider UI feedback or normalization.

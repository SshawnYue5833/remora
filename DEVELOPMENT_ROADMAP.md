# Remora — Development Roadmap

Single-day implementation/validation sprint: **2026-12-13** (local environment).
Phases were completed sequentially; every phase was compiled/launched in WeChat
Developer Tools before moving on to final E2E testing.

## Phase 0 — Environment inspection

- Project directory was empty at start.
- WeChat Developer Tools found at `D:\Programs\wechatDevTool`.
- Node 24, npm 11, Chrome/Edge, ffmpeg available.
- DevTools account had a valid mini-program test AppID
  (`wx1acffb56e0850b81`); `touristappid` was rejected by the CLI while logged in.
- Developer Tools CLI and agent/MCP tools inspected; automation enabled on port
  9420.
- No existing work was overwritten.

## Phase 1 — Foundation

Status: **done**

- TypeScript Mini Program scaffold with `useCompilerPlugins: ["typescript"]`.
- Remora branding, light-white/GTD design tokens, reusable surfaces, solid
  colour-coded ribbons, marker highlights, custom bottom nav.
- Localization infrastructure (zh-CN/en), detection, persistence, key parity.
- Data models, storage adapter, service interfaces/implementations, mock auth.
- Demo seed (22 pages, media, moods, AI, recycle).
- Generated local icon/mood/illustration/demo media set.

## Phase 2 — Diary core

Status: **done**

- Warm greeting header, avatar, wordmark, search shortcut.
- Week strip + expandable 42-cell month grid, swipe/arrow navigation, Today
  shortcut, entry dots.
- Summary cards and daily timeline.
- Create/edit/detail with date/time, title/body, mood, intensity, favourite,
  tags, location.
- Draft autosave, unsaved-edit alert, AI preservation, outdated-analysis state.
- Empty states and a floating New action; FAB hides while the month is open.

## Phase 3 — Multimedia

Status: **implemented; partially validated**

- Photo selection/capture (multiple) and video selection/capture via
  `wx.chooseMedia` with legacy fallbacks.
- Voice recording via `RecorderManager` (mp3, 60s cap), pause/resume, overlay.
- Local copy pipeline, thumbnails for video, missing-media UI, audio playback.
- Handwriting canvas with colours, undo, clear, 2× PNG export, attach.
- Mock speech-to-text appends a clearly labelled transcript.
- Validated in simulator: mocked album import/copy/render/purge, handwriting
  draw/copy/save/render/purge, video element render.
- Voice recording could not be verified in the simulator: attempts either failed
  to start or produced no file. It requires real-device verification. Native
  camera/album UI and full-screen preview also need a device.

## Phase 4 — AI and mood

Status: **done**

- Manual AI insights, deterministic local summaries, suggested mood, themes,
  moments, questions, suggestion, refined version.
- Original content protected; refined text requires explicit confirmation.
- Analysis stored separately and marked outdated after edits.
- Mood selector 3×3 custom icons, intensity, check-ins, mood history, weekly
  chart, distribution.
- AI/companion never diagnose; no medical copy.

## Phase 5 — Wellbeing and insights

Status: **done**

- Wellbeing screen with check-in, weekly bars, mood mix, history.
- Morning/evening/gratitude prompts opening prefilled editors.
- 4-4-4-4 breathing exercise with animated circle and timer.
- Local companion with deterministic empathetic replies and persisted chat.
- Insights screen: weekly activity, monthly stats, mood trend, themes, on this
  day, monthly recap, favourite memories, empty state.

## Phase 6 — Search, recycle, settings

Status: **done**

- Offline search + mood/media/favourite/date-range filters with a bottom sheet.
- Recycle bin with restore, missing-media check, permanent delete, 30-day purge.
- Profile: name edit, stats, language, AI language, reminder preference,
  privacy page, storage usage, recycle, search, export, reset demo, future
  sync/Plus placeholders, logout.
- Welcome screen after logout with two language chips.
- Local storage copy clearly explains limitations.

## Phase 7 — Polish and testing

Status: **done, with real-device items remaining**

- Visual review against the references: light-white paper, GTD palette, solid
  section labels, sticky notes, marker highlights, illustrations, compact nav.
- Fixed: directory imports causing a blank app, unsupported WXML object literal,
  tab roots/back arrow, native home button, FAB covering expanded calendar,
  locale-aware editor time label, placeholder wrapping.
- 122 automated logic/static checks pass.
- Full simulator E2E flow passes (create, AI, apply, edit/outdated, soft delete,
  restore, permanent delete, search, filters, check-in, prompts, companion,
  profile language, welcome language, handwriting local media, reset).
- Restart persistence verified for language, pages, moods, user/session, and
  local audio reference.
- No runtime console errors in E2E/media/persistence runs.
- UI utility icon set replaced with **Icons8 Windows 11 Outline** (local PNGs,
  ink/tab recolouring, visible attribution); illustrations were intentionally
  kept.
- Mood faces redrawn as **monochrome line emoji** matching the supplied
  reference; summary/stat icon tiles enlarged 1.5× and moved to the card
  top-right.
- Bottom-tab icons replaced with **Iconsax Linear** (MIT) — `book-saved`,
  `heart`, `chart`, `profile` — recoloured for idle/active states.
- Colour system switched to the supplied **GTD palette**, finalised as light
  white `#FFFFFF` plus bright yellow, orange and blue only; earlier green and
  red-orange accents folded into blue and orange; icons and mood faces
  recoloured navy; section labels turned solid colour blocks.

## Known issues / remaining work

### Must validate on a physical device

- Camera and album permission dialogs; actual photo/video capture.
- Video recording, duration/format compatibility and playback performance.
- Microphone permission and real voice recording/playback; simulator produced no
  recorder file.
- Full-screen native image/video preview.
- Real filesystem quota behavior and large-media performance.
- Keyboard behavior with fixed editor/companion bars on small devices.
- Native action sheets/pickers on iOS vs Android.

### Product backlog

- Generate photo thumbnails and thumbnail cache cleanup.
- Orphan media cleanup for abandoned new entries.
- True offline speech recognition (if platform-supported) with explicit consent.
- Daily reminder delivery via WeChat subscription messages (requires backend/
  template configuration; currently a local preference only).
- Cloud sync/backup as an explicitly opt-in, separate feature (not present).
- Remora Plus / subscriptions (placeholder only).
- More detailed export options (file/share) without uploading.
- Accessibility polish: larger text mode, screen-reader pass on device.
- Performance pass for very large diaries (indexing/pagination).

### Explicitly out of scope

- Japanese localization.
- Real AI or external API calls.
- Payments.
- Social features.
- Cloud media storage.

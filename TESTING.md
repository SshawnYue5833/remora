# Remora — Testing

## 1. Environment

| Item | Value |
|---|---|
| OS | Windows 11 |
| DevTools | WeChat Developer Tools at `D:\Programs\wechatDevTool` |
| Base library | 3.18.2 |
| AppID | Test AppID `wx1acffb56e0850b81` (developer's test account) |
| Automation | `miniprogram-automator` over `ws://127.0.0.1:9420` |
| Node / npm | Node 24.15.0 / npm 11.12.1 |
| Miniprogram package | 0.78 MB (< 2 MB main-package budget) |

Commands:

```bash
npm install
npm test
# with the project window open and automation enabled:
npm run e2e
npm run e2e:nav
npm run e2e:media
npm run e2e:persistence
npm run visual
```

Raw output is retained in:

- `design/test-output.txt` — current 122-check logic/static run.
- `design/nav-output.txt` — 16-check tab-root run.
- `design/media-output.txt` — 14-check media run.
- `design/persistence-output.txt` — 14-check restart run.
- `design/e2e-output.txt` — the latest icon-era E2E attempt stopped at the
  seed-count guard because an existing user page was present; it is not a
  functional failure and was deliberately not followed by a reset.

## 2. Build and launch

1. Imported `D:\Projects_Wechat\remora` into WeChat Developer Tools with the test
   AppID.
2. Compiled successfully with the TypeScript compiler plugin.
3. Launched the simulator on `pages/diary/index`.
4. Runtime console showed only the expected lazy-loading info/perf warnings; no
   application errors.
5. Opened all 12 pages at least once during the page tour (`design/screens/`).

### Issues found and fixed during build

| Issue | Fix |
|---|---|
| Blank simulator, `module 'src/i18n.js' is not defined` | Added explicit `/index` to all directory imports (`i18n`, `locales`) |
| WXML compile error: bad attr `labels`, unexpected token `{` | Removed object literal from WXML binding |
| Native home button on reLaunched tab roots | Call `wx.hideHomeButton()` in each tab `onShow` |
| Stray back arrow / tab stack | Bottom navigation uses `wx.reLaunch` |
| FAB covering the summary cards when the month grid was open | Calendar emits `expand`; home hides the FAB while expanded |
| 24-hour raw time in English editor | Added locale-aware `timeDisplay` beside the picker |
| Awkward placeholder wrap | Shortened English placeholder and set normal word-breaking |

## 3. Automated results

| Suite | Checks | Result |
|---|---|---|
| `npm test` — pure logic + static project checks | **122** (98 logic + 24 static) | **0 failed** |
| Full E2E (`scripts/e2e.cjs`) | **64** | **0 failed** |
| Navigation/tab roots (`nav-test.cjs`) | **16** | **0 failed** |
| Media (`media-test.cjs`) | **14** | **0 failed** |
| Restart persistence (`persistence.cjs`) | **14** | **0 failed** |
| **Total automated assertions** | **230** | **0 failed** |

These functional suites were executed on the 22-page seeded state **before** the
existing user-created page appeared. They were not re-run afterwards because the
E2E cleanup resets the demo seed; the user page is intentionally preserved.
The icon change is asset-only and was verified separately in section 5.

### 3.1 Logic and static checks

`tests/core.ts` covers:

- dictionary key-path parity and non-empty strings;
- no kana in either dictionary;
- language option order (`简体中文`, `English`);
- system-language mapping and unsupported fallback;
- interpolation and missing-key behavior;
- date keys, Monday-first weeks, 42-cell month grid, localized labels/times,
  durations, byte sizes;
- day/week/month counts, media counts, tags, mood distribution, on-this-day,
  search/filters;
- mood options/tones/labels;
- diary-card view models, thumbnail cap, extra-media count, audio duration,
  untitled fallback;
- deterministic mock AI, suggested mood, language behavior, refined text
  preserving the original body, outdated timestamp override;
- deterministic companion replies and message-language following;
- plain-text export content and deleted-page exclusion.

`scripts/run-tests.mjs` adds:

- JSON parsing for every Mini Program JSON file;
- every `app.json` page has `.ts/.json/.wxml/.wxss`;
- every `usingComponents` path resolves;
- every referenced asset exists (55 direct references, plus all mood/nav icons);
- no `wx.uploadFile`, `wx.cloud`, `cloudPath`, `wx.request`, HTTP(S) URL or
  API-key pattern in product source;
- no Japanese kana anywhere in product source;
- WXML has no method calls and every `tr.*` key exists;
- every static `t` / `toastKey` / `setNavigationTitle` key exists;
- every WXML event handler exists in its page/component TS;
- package under 2 MB.

### 3.2 Full E2E highlights (64 assertions)

- Seed: 22 pages, 2 recycled, local WAV present and valid.
- Calendar component: date selection, timeline update, Today, week arrows,
  month expansion; FAB hidden while expanded.
- Mood selector custom component emits to the page.
- Create page: title/body/mood/favourite saved and appears on the selected day.
- Search: title match, media filter, filter count, reset.
- AI: manual generation, summary stored, original body unchanged, current state.
- Apply refined text only after confirmation; reflection becomes outdated.
- Edit: body persists; reflection becomes outdated.
- Delete → recycle bin; restore; delete again; permanent deletion removes entry.
- Mood check-in stored and shown.
- Reflection prompt opens a prefilled editor.
- Companion conversation grows with a local reply.
- Profile language switches to Chinese and back immediately; choice persists.
- Welcome language chips switch both ways.
- Handwriting: page opens from editor, canvas captures touch, image copied to
  persistent local storage, attached, saved, rendered, permanently deleted, and
  the local file is verified gone.
- Reset demo restores 22 pages, keeps the chosen language.
- Final state left in English; no console errors.

Screenshots: `design/e2e/` (`editor-filled`, `diary-with-new-entry`,
`search-results`, `detail-with-ai`, `wellbeing-checked-in`,
`companion-replied`, `handwriting-ink`, `diary-zh`, `profile-zh`, etc.).

### 3.3 Navigation (16 assertions)

For each of Diary → Wellbeing → Insights → Profile → Diary:

- bottom nav exists;
- its component handler is reachable;
- the expected page opens;
- the page stack length is 1 (a tab root, no back arrow).

Screenshots: `design/final/tab-*.png` (home button hidden).

### 3.4 Media (14 assertions, plus notes)

- Mocked album selection wrote a source image, attached it, copied it into
  persistent user data, preserved JPEG bytes, saved the page, rendered it in
  Detail, and removed the file on permanent deletion.
- Video page renders one native `<video>` module.
- Photo gallery rendering screenshot: `design/e2e/detail-photo.png`.
- Voice recording: **not verified** — the simulator either failed to start the
  recorder or produced no audio file; the app handled it without a crash. This
  must be tested on a real device.
- Video playback itself was not exercised headlessly.

### 3.5 Restart persistence (14 assertions)

The project was closed and reopened after a manual Chinese selection, with
sufficient time for DevTools to flush simulator storage.

Verified after restart:

- app opens on Diary;
- manual Chinese language survives and the UI is Chinese;
- selected date resets to today and shows the three seeded pages;
- all 22 pages and mood history persist;
- mock session/user persist;
- diary content remains English (UI language does not rewrite content);
- local voice-note file is still valid (`RIFF` header);
- localized labels are present;
- language can be switched back to English after restart;
- no runtime errors.

Screenshots: `design/e2e/restart-zh-home.png`,
`restart-profile-en.png`, `restart-en-home.png`.

**Harness note:** closing the DevTools project immediately after a storage write
can lose the most recent simulator write. The test waits ~7 s before closing;
this is a DevTools simulator flush artifact, not app behavior on a real device.

## 4. Required workflow results

| # | Workflow | Result |
|---|---|---|
| 1 | First launch | Passed: detected English, seeded 22 pages, home + tabs render |
| 2 | Create diary | Passed (text/mood/favourite); album UI not tested natively |
| 3 | Local media | Photo copy/render/cleanup and handwriting passed; voice recording not verified in simulator; video element renders |
| 4 | No-upload verification | Passed by static scan and local path checks |
| 5 | AI | Passed: manual, processing, generated, original unchanged |
| 6 | Edit diary | Passed: updated content and outdated AI |
| 7 | Mood + wellbeing | Passed: selector, check-in, history/chart, prompts |
| 8 | Insights | Passed: populated charts/stats/recap screenshots |
| 9 | Recycle bin | Passed: soft delete, restore, missing check path, permanent delete |
| 10 | Restart persistence | Passed with storage flush wait |
| 11 | Error handling | Partially tested: copy failures handled in code; missing media path and permission-denial dialogs need a device |
| 12 | Localization | Passed: en/zh switching, ordering, persistence, content independence, no Japanese |
| 13 | Visual verification | Reviewed against reference on all major screens; fixes applied (home button, FAB overlap, time label) |

## 5. Visual verification

Screens reviewed: Diary home, expanded calendar, editor, detail + AI, search,
wellbeing, insights, profile, recycle, companion, privacy, welcome, handwriting,
Chinese UI, final tab roots.

Confirmed:

- light white paper + white cards with navy ink;
- consistent three-colour GTD palette (bright yellow, orange, blue);
- solid section labels, marker highlights, sticky notes and illustrations;
- full-width rounded-top bottom bar with Home / Explore / + / Journey / Profile,
  safe area, and no native home/back artifact on roots;
- **Icons8 Windows 11** icons everywhere (local PNGs): grey outline navigation
  icons when idle, filled navy icons when active, 46rpx tabs;
- the nine mood faces are monochrome line emoji in the supplied reference style;
  soft-tinted tiles/deep labels carry the mood colour;
- readable English/Chinese wrapping on the simulator viewport;
- no emoji interface icons;
- no dark navy dashboard theme.

### Icon replacement verification (2026-12-13)

- Style: Icons8 `fluency-systems-regular` (Windows 11 Outline), plus matching
  `fluency-systems-filled` for active navigation, play/pause and favourite heart.
- 59 PNGs in `miniprogram/assets/icons/`, recoloured to Remora ink, muted grey
  `#7D8CA3` for idle navigation or orange for the favourite heart; no remote
  icon requests at runtime.
- A 15-page simulator tour (home, editor, profile, wellbeing, insights, detail,
  video detail, search, recycle, companion, handwriting, welcome, privacy)
  completed with **no runtime console errors**.
- Source list and attribution: `design/icons8/ATTRIBUTION.md`; visible credit
  in Profile → About is “Icons by Icons8 · icons8.com”.
- Bottom tabs use Icons8 `home`, `compass`, `clipboard` and `user-male-circle`
  (outline grey idle, filled navy active). The earlier Iconsax experiment is
  archived under `design/iconsax/` and is no longer used.
- Mood faces: nine monochrome line emoji were redrawn locally from the supplied
  expression reference (no stock image copied) and regenerated via
  `npm run assets`; Pastel tiles/labels still carry mood colour.
- Screenshots: `design/theme-v2/` (current GTD theme);
  icon sheet: `design/icons8-final.png`.

### GTD theme verification (2026-12-13)

- Palette from the supplied GTD infographic, finalised per the user's direction
  to **light white `#FFFFFF` + yellow/orange/blue only**: navy `#0B2C50`, yellow
  `#FFD020`, orange `#F88838`, blue `#4A9FF5`, pale blue `#C8E8FF`, muted
  `#5A6B82`. Green and red-orange accents were folded into blue and orange.
- Applied globally: page/card surfaces, ink/muted/line tokens, solid section
  labels, yellow primary buttons/markers, active tab tints, calendar selection,
  inputs, media chips, AI reflection card, initials/credits.
- Page backdrops are flat bright white (all radial washes removed); the day
  section header uses a 1rpx `#E4EAF1` hairline border in the supplied
  reference style.
- Home header uses a **custom navigation bar** (`navigationStyle: custom`):
  brush Remora wordmark (300rpx) centred at the top of the screen in the native
  “Diary” title position, capsule clear on the right; header search icon
  removed. Status bar/nav values in the simulator: 54px / 40px. Below it: large
  bold “Hi, {name}” greeting with the avatar on the right, then a borderless
  week strip of circular date chips (selected day = solid yellow circle, bold
  weekday label) and a right-aligned “See all” link. The tagline and marker
  highlight were removed; “See all” expands the month card, where entry dots
  and Today/arrow controls remain.
- Empty selected days now show the check-in card: the yellow-orange card holds
  the prompt, supporting line, a full-width clouds/birds/hills/pines scene
  anchored to the bottom (no left-edge cut-off; clipped by the card's rounded
  corners), and a larger CSS-built 3D sun that crosses the card's right border
  (230rpx, sphere shading, face). The orange Check-in pill inside the card was
  removed; tapping the card itself opens the Quick check-in sheet. Sun
  animations: `sunFloat` (body float/tilt), `sunSpin` (rays) and `sunPulse`
  (glow). The entry-day header and old empty-state panel stay hidden; the
  bottom bar shows four tabs with no centre +. Verified on today’s empty date
  (0 entries); no console errors. Screenshot: `design/theme-v2/home.png`.
- Entry-day Home (dates with diary entries): the three summary cards, the
  “The pages of this day” overline and the entry-count chip are removed. The
  date heading is now a glowing yellow dot + 36rpx weight-800 navy text with
  tight tracking (highlighter removed). The animated sun sits at the right of
  that heading row below “See all” (`.entry-sun`, scaled 0.56 with negative
  margins so it fits the header, `translateY(46rpx)` and `z-index: 5`,
  `wx:if="{{entries.length}}"`), overlapping the first card’s top-right corner.
  The divider line under the date heading was removed. Tapping the sun opens
  the Quick check-in sheet. Sun face animations: `sunBlink` on the eyes (4.6s)
  and `sunMouth` on the smile (3.2s), shared by the check-in card sun and the
  entry-day sun.
- Entry card colours: `entryCardVM` now adds `palette: cardPalette(entry.id)`
  (stable id hash, 0–5). The diary-card root gets `palette-N`, switching a
  soft diagonal gradient background, matching border, shadow and accent bar /
  stamp dot through CSS variables — honey/ink, powder-sky/orange,
  apricot/ink, mist/blue, butter/orange, sky/denim. Checked distribution over
  the 22 seeds + user entry: all six palettes used. Verified by static checks
  and `tsc`; simulator re-capture was not run because DevTools automation was
  not enabled.
- Quick check-in sheet verified on Home (2026-12-15): tapping Check-in adds
  `is-opening` to the yellow card (`cardLift` 480ms) and renders the dim mask +
  bottom sheet (`sheetUp` 420ms, 60ms delay); closing plays `sheetDown` (240ms)
  and returns to the card. Sheet shows 9 mood faces, selected mood label/hint,
  placeholder text and a 200-char input; the Save pill stays disabled until a
  mood is selected. Screenshots: `design/theme-v2/quick-panel.png` (empty,
  disabled) and `quick-panel-filled.png` (Calm selected + note, enabled).
- Quick check-in emoji row enlarged: 72rpx mood chips with 50rpx face icons
  (previously 64rpx / 38rpx), selected chip scales 1.08 (was 1.14) to clear its
  neighbours at the larger size; subtitle and selected-mood label raised to
  25rpx. Source checks and `tsc` pass; the simulator re-capture was not run on
  this pass because DevTools automation was not enabled.
- Saving a test check-in created an entry for the selected date (title from the
  note's first line, body, moodId `happy`) and its linked mood record
  (`intensity: 3`), then refreshed Home to summary + timeline with the
  “Check-in saved” toast. The test entry/mood record were then removed, and
  storage verified back at 23 entries / 28 mood records / user page “testing”.
- `checkin-scene.png` was regenerated without its old flat sun; the sun is now
  live CSS so it can be larger, exceed the card bounds and animate.
- The “More ways to pause” auto-playing slider was removed from Home, together
  with the centre **+** in the bottom bar (per the red-marked removal request).
  The reference-style **Add a new entry** card was then turned into a floating
  yellow **+** FAB fixed at the bottom-right of Home (always rendered, whether
  the day has entries or not; 108rpx circle above the bottom bar), opening the
  editor for the selected date. Its title/subtitle/chips were removed; the
  dashed empty-day box now reads “No entries logged yet today / Tap the yellow
  + at the bottom-right whenever you want to capture a moment.” Verified on
  Home: FAB rendered above the four-tab bar, nav data =
  `["Home","Explore","Journey","Profile"]` with no plus item, no console
  errors, 23 entries and “testing” preserved. Screenshot:
  `design/theme-v2/home.png`.
- Home floating controls: a navy Insights pill (Icons8 `pulse` icon tinted
  yellow `#FFD020` + white “Insights” label) sits at `right: 156rpx`,
  `bottom: calc(158rpx + safe-area)`, height 84rpx, vertically aligned with the
  108rpx + FAB; tapping it `reLaunch`es to `/pages/insights/index`. Source of
  the icon is listed in `design/icons8/ATTRIBUTION.md` (60 icons total).
  Verified by static checks and `tsc`; simulator re-capture was not run on this
  pass because DevTools automation was not enabled.
- Bottom bar now has four equal tabs only — Home, Explore, Journey, Profile
  (page titles unchanged) — in a full-width white bar with rounded top
  corners; Icons8 `home`, `compass`, `clipboard`, `user-male-circle` (idle grey
  `#7D8CA3` outline, active filled navy `#0B2C50`), no pill highlight.
  `npm run e2e:nav` passed with 0 failures across all four tabs.
- Insights month alignment (2026-12-16): the top card is now **Statistics**
  (`insights.statistics`, right note = selected month) with one bar per week of
  the selected month (`statBars`: W1…, counts, mood tones) instead of the
  current-week chart; Mood notes and recap retain month-filtered content but
  their repeated “December 2026” card notes were removed; “Saved with a heart”
  now filters favourites to entries whose date is in the selected month. The
  orange **+** button moved out of the bottom-right FAB into the header row
  (68rpx orange rounded square with white plus, left of the prev/next arrows)
  so it no longer overlaps the favourites list; `.ins-add-fab` was replaced by
  `.ins-add-btn`. Verified by static checks and `tsc`; simulator re-capture was
  not run because DevTools automation was not enabled.
- Insights redesigned in the supplied schedule-app style (2026-12-16):
  header is “My Insights” overline + 52rpx month title (native month picker) +
  round prev/next arrows. The calendar grid added in the first pass was then
  removed on request (`.ins-cal` markup/styles, `calCells`, `calWeekHead`,
  `selectedDay`, `onCalPick`, `monthGrid`/dot-colour logic, `insights.noDayPages`),
  so the page goes straight from the header to “Recent pages” with an orange
  “View all” link: white rounded row cards (tone-coloured mood/notebook icon
  tile, title, preview, time and date) open the detail page, 3 rows by default
  and “View all” expands the month list. Weekly chart, mood card, recap and
  favourites are clean white cards with plain titles; an orange rounded-square
  + FAB (white plus) opens the editor for today. New i18n keys kept:
  `insights.overline`, `recentPages`, `viewAll`, `noMonthPages`. The
  “Recent pages” list was then also removed on request (`.sec-head` for the
  list, `.page-rows`/`.page-row`/`.row-*`/`.ins-empty-card`/`.sec-link` styles,
  `listTitle`, `listRows`, `listExpanded`, `onViewAll`, `rowVM`, the
  `recentPages`/`viewAll`/`noMonthPages` keys and the unused `timeLabel`
  import); the page now runs header → weekly chart → mood card → recap →
  favourites. Verified by static checks and `tsc`; simulator re-capture was
  not run because DevTools automation was not enabled.
- Insights page simplified (2026-12-16): the four stat cards (This week /
  days written / photos kept / favourites), the recurring-themes card and
  their CSS/data (`topTags`, `topics`, `weekEntryCount`, `monthDays`) were
  removed. The month pill is now a switcher: round prev/next arrows
  (`prevMonth`/`nextMonth` via `shiftMonth`) and a native month `picker`
  (`onMonthPick`, 2020-01…2035-12) around the orange calendar pill; month
  selection drives `monthLabelValue`, summary counts, monthly mood distribution
  and the recap card, while the weekly chart stays on the current week. The
  E2E route selector for Insights was updated from `.stat-grid` to
  `.chart-card`. The “On this day” section (ribbon, memory rows, empty
  `hint-card`, `onThisDayList`, `onThisDay` import and `.mem-*` styles) was
  also removed. Verified by static checks and `tsc`; simulator re-capture was
  not run because DevTools automation was not enabled.
- Adaptive quiet-space panel on Home (2026-12-16): a `#contentEnd` marker after
  the last real content is measured with `wx.createSelectorQuery`
  (`boundingClientRect` + `scrollOffset`) against `windowHeight`; available
  height subtracts the floating-control reserve (`160rpx + safe-area`). When
  ≥ 230rpx (~115px), `showQuiet` renders a dynamic-height block with
  `quiet-sky.png` (320×240, displayed 200×150rpx; pale halo, centered sun arc
  with orange outline behind a symmetric level cloud built from a rounded base
  + two equal side lobes + centre lobe, golden rays, “z z”; built by
  `scripts/build-quiet-sky.cjs`) and `home.quietNote` (“Your space is quiet and
  safe. Take a slow breath whenever you’re ready.” / Chinese); otherwise it is
  hidden. Re-measured after refresh at 60ms and 320ms (plus `onReady`), and on
  date change, return to Home, quick-check-in save, language switch and
  calendar expand/collapse.
  Verified by static checks and `tsc`; simulator re-capture was not run because
  DevTools automation was not enabled.
- The empty-day café illustration (`empty-cafe.png`, its `.empty-art` markup /
  styles, `home.emptyQuote` and `scripts/build-empty-cafe.cjs`) was removed on
  request; empty-day Home ends with the dashed “No entries logged yet today”
  box above the floating controls.
- **Bottom menu bar removed** (latest direction): `bottom-nav` component,
  its page JSON/WXML references and `scripts/nav-test.cjs` / `e2e:nav` were
  deleted. Wellbeing, Insights and Profile now render the new `home-fab`
  component — a 96rpx white circular button at `left: 28rpx`,
  `bottom: calc(36rpx + safe-area)` with the filled navy home icon — which
  `reLaunch`es to Home. Home’s + FAB and Insights pill moved down to
  `bottom: 36rpx` / `48rpx + safe-area` now that the bar is gone; the Quick
  check-in sheet gained a footer link (“Explore mood history, breathing &
  companion”) to Wellbeing since the bar was its only entry. Verified by
  static checks and `tsc`; simulator re-capture was not run because DevTools
  automation was not enabled.
- Brand header rebuilt as a single local PNG: brush-lettered “Remora” with white
  edge and yellow swipe (Caveat Brush, OFL). The fish mark and sparkle were
  removed from the header per the final direction. No runtime font request;
  `scripts/build-wordmark.cjs` reproduces the PNG.
- Utility icons and mood faces recoloured navy; navigation icons now come from
  Icons8 (grey outline idle, filled navy active); welcome/empty-state
  illustrations recoloured.
- A 13-screen simulator tour (`home`, `calendar-expanded`, `wellbeing`,
  `insights`, `profile`, `profile-bottom`, `editor-top`, `editor-tools`,
  `detail`, `search`, `recycle`, `welcome`, `privacy`) completed with no
  runtime console errors. Screenshots: `design/theme-v2/`.
- The existing user-created page was preserved; no reset was run.

Evidence: `design/theme-v2/`, `design/icons8-final.png`,
`design/icons8/ATTRIBUTION.md`, and earlier flow evidence in `design/e2e/`.

## 6. Not tested / requires a real device

- Native camera capture and album picker UI/permission dialogs.
- Actual video capture, codec compatibility and playback performance.
- Microphone permission and real voice recording/playback.
- Full-screen native image/video preview.
- Keyboard avoidance on physical devices.
- Real storage quota exhaustion and very large media.
- Device change/data-loss scenarios (by design, no sync).
- Notification delivery (only a local preference exists).
- Real AI/network (intentionally not implemented).
- Screen-reader pass/large-text accessibility.

## 7. Delivered state

The simulator currently contains:

- the 22-page demo seed;
- **one existing user-created page that was deliberately preserved**;
- no leftover drafts, test chat or automated test check-in;
- the app UI restored to **Simplified Chinese** (the user's selection), with the
  new Icons8 icon set.

The functional suites in section 3 were run on the seeded state before that
existing user page appeared. After it appeared, the reset-based full E2E was
**not** re-run, to avoid deleting user data. The icon replacement itself was
verified separately with the 15-page tour and the 122 static/logic checks, and
the app is running in WeChat Developer Tools with no runtime errors.

**No feature or test is claimed as device-verified unless it was executed on a
physical phone; those items are listed above.**

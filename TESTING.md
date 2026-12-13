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
| Miniprogram package | 0.77 MB (< 2 MB main-package budget) |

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

- `design/test-output.txt`
- `design/e2e-output.txt`
- `design/nav-output.txt`
- `design/media-output.txt`
- `design/persistence-output.txt`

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
- every referenced asset exists (54 direct references, plus all mood/nav icons);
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

- warm cream paper + white cards;
- consistent pastel semantic palette;
- ribbons, marker highlights, sticky notes and hand-drawn assets;
- compact pastel nav with safe area and no native home/back artifact on roots;
- consistent rounded line-art icons and the 9-mood family;
- readable English/Chinese wrapping on the simulator viewport;
- no emoji interface icons;
- no dark navy dashboard theme.

Evidence: `design/final/` and `design/e2e/`.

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

After the final runs, the simulator is left in **English**, with the **demo seed
(22 pages)** restored. Test entries, drafts and test media were removed. The
app is running in WeChat Developer Tools with no runtime errors.

**No feature or test is claimed as device-verified unless it was executed on a
physical phone; those items are listed above.**

# Remora

A local-first multimedia diary built as a native WeChat Mini Program.

Remora is a warm, paper-inspired personal notebook: write a page, attach photos,
video, a voice note or a handwritten sketch, note a mood, and come back to a
gentle view of your own days. Everything — text, media, moods and AI-style
reflections — is kept on the device.

![Diary home](design/theme-v2/home.png)
![Expanded calendar](design/theme-v2/calendar-expanded.png)
![Insights — schedule-style month calendar and recent pages](design/theme-v2/insights.png)
![Wellbeing mood picker](design/theme-v2/wellbeing.png)
![Profile with Icons8 menu icons](design/theme-v2/profile.png)
![AI reflection](design/theme-v2/detail.png)

Screenshots show the Chinese UI; switch in Profile → Language.

## Highlights

- **Native WeChat Mini Program** — TypeScript, WXML, WXSS, no WebView app shell.
- **Light white + yellow/orange/blue palette** — white paper and cards, navy ink,
  bright yellow CTAs/highlights, orange and blue accents, solid colour-coded
  section labels and marker details drawn from the supplied GTD reference.
- **Brush wordmark** — a hand-brushed “Remora” with a white edge and yellow
  swipe, styled after the supplied *Atomic Habits* reference and baked to a
  local PNG (Caveat Brush, OFL); no header decorations.
- **Icons8 icon set** — the Windows 11 Outline family
  (`fluency-systems-regular`) for utility icons and the bottom navigation
  (home, compass, clipboard, user-circle), with matching filled variants for
  active tabs and the favourite heart. Idle nav icons are grey; active ones are
  filled navy. The nine mood faces were redrawn as simple monochrome line emoji
  in the supplied reference style; illustrations remain Remora's own.
  Summary/stat icon tiles are enlarged 1.5× and pinned to the top-right of each
  card.
- **No bottom menu bar — floating navigation instead** — the tab bar was
  removed. Home keeps floating controls at the bottom-right: the yellow **+**
  add-entry FAB and the navy **Insights** pill. Wellbeing, Insights and Profile
  each carry a floating circular **Home** button at the bottom-left
  (`home-fab` component) to jump back Home. Profile opens from the Home avatar;
  Wellbeing (Explore) opens from the Quick check-in sheet footer link.
- **Home header + expandable calendar** — custom top bar with the brush Remora
  wordmark centred where the page title was, large “Hi, {name}” greeting with
  avatar, then a borderless Monday-first week strip of circular date chips with
  a solid-yellow selected day and a “See all” link. Swipe moves the week; “See
  all” opens the month card with Today/arrows, entry dots and “Back to the week”.
  On a day with no pages, the summary/timeline header is replaced by a yellow
  check-in card (full-width rolling hills/clouds/pines scene clipped to the
  card and a large animated 3D sun that overlaps the card edge). Tapping the
  card pulses it and slides up a Quick check-in sheet — pick one of nine mood
  faces, jot what you are thinking, and save; it creates a dated entry + mood
  check-in and refreshes Home.
  Below the card sits a dashed “No entries logged yet today” box. On days with
  no or only a few entries, the page measures the remaining blank space and,
  when it is large, fills it with a small cloud-and-sun illustration and “Your
  space is quiet and safe…” note. A yellow
  floating **+** button is always fixed in the bottom-right corner to start a
  new page (the earlier “Add a new entry” card and slider were removed). Next to
  it, a navy **Insights** pill with a yellow pulse icon jumps straight to the
  Insights page. On entry days the timeline cards use six soft duotone palettes
  picked per entry (honey, sky, apricot, mist, butter, denim) instead of plain
  white cards.
- **Multimedia, local only** — photos, video, voice and handwriting are copied
  into persistent Mini Program storage (`wx.env.USER_DATA_PATH`).
- **Mood and wellbeing** — nine hand-drawn SVG-derived mood icons, intensity,
  check-ins, mood history, reflection prompts and a 4-4-4-4 breathing exercise.
- **On-device demo AI** — manually triggered reflection, suggested mood,
  themes, questions and a refined version; the original text is never replaced
  without explicit confirmation.
- **Search and recycle bin** — offline search across titles/text/tags/dates,
  filters, 30-day soft deletion, restore and permanent deletion.
- **Simplified Chinese + English** — first-launch detection, fallback to
  Simplified Chinese, manual selection, immediate switching and persistence.
  Japanese is intentionally absent.
- **No uploads, no cloud, no network calls.**

## Run it in WeChat Developer Tools

1. Open WeChat Developer Tools (installed here at `D:\Programs\wechatDevTool`).
2. Import/open the project folder `D:\Projects_Wechat\remora`.
   `project.config.json` already points `miniprogramRoot` at `miniprogram/`.
3. The project is configured with the developer's WeChat **test AppID**
   `wx1acffb56e0850b81`. Use another test AppID if the project moves to a
   different WeChat account. No AppSecret or backend is required.
4. Base library: **3.18.2** (or a recent library that supports
   `useCompilerPlugins: ["typescript"]`).
5. Press **Compile**. There is no npm build step for the Mini Program itself.

> The root-level `app.js`, `app.json`, `app.wxss`, `pages/`, `utils/` and
> `sitemap.json` are DevTools quickstart leftovers outside `miniprogramRoot`.
> Only `miniprogram/` is compiled and packaged.

### Test tooling

`package.json` is only for local tests and asset generation; it is not packaged
into the Mini Program.

```bash
npm install
npm test                 # TypeScript build + 98 logic assertions + static checks
npm run e2e:nav          # custom tab roots / navigation (needs DevTools automation)
npm run e2e:persistence  # manual language + data after restart
npm run e2e:media        # local photo copy, cleanup, voice/video checks
npm run e2e              # full UI flow (create, AI, edit, recycle, handwriting…)
npm run visual           # calendar/FAB screenshots
npm run icons8           # re-download the local Icons8 utility icon set
```

Automation requires the project window to be open and automation enabled:

```bash
cd /d/Programs/wechatDevTool
./cli.bat open --project "D:/Projects_Wechat/remora"
./cli.bat auto --project "D:/Projects_Wechat/remora" --auto-port 9420 --trust-project
```

The scripts connect to `ws://127.0.0.1:9420`. See [TESTING.md](TESTING.md) for the
full report and real-device caveats.

### Regenerating artwork

`npm run assets` regenerates the **mood icons, illustrations and demo photos/
video** from the local Chrome/Edge + ffmpeg installation. UI utility icons are
downloaded locally from Icons8 with `npm run icons8`; the asset generator is
guarded so it will not overwrite them.

### Icon attribution

All UI icons — utility and bottom navigation — are from
[Icons8](https://icons8.com/icons/all), Windows 11 Outline style
(`fluency-systems-regular`) plus the matching filled style
(`fluency-systems-filled`) for active tabs and the favourite heart. They are
local PNGs recoloured in Remora colours; the app never loads icons remotely.
Credits are shown in Profile → About as “Icons by Icons8 · icons8.com”. Exact
source list: [design/icons8/ATTRIBUTION.md](design/icons8/ATTRIBUTION.md).
Confirm the appropriate Icons8 license before a commercial release. The
earlier Iconsax navigation experiment is archived under `design/iconsax/` and
is no longer used.

### Wordmark font

The brand PNG is rendered at build time with **Caveat Brush** (SIL Open Font
License 1.1), used only by `scripts/build-wordmark.cjs`. The app embeds the
resulting PNG and makes no font request at runtime. Source/licence:
[design/fonts/ATTRIBUTION.md](design/fonts/ATTRIBUTION.md) and
[design/fonts/OFL-CaveatBrush.txt](design/fonts/OFL-CaveatBrush.txt).

## Project structure

```text
miniprogram/
  app.ts / app.json / app.wxss
  assets/           icons, mood art, illustrations, demo media
  components/       home-fab, calendar-panel, diary-card,
                    mood-selector, empty-state
  pages/            diary, editor, detail, wellbeing, companion,
                    insights, profile, search, recycle, handwriting,
                    privacy, welcome
  src/
    domain/         pure mood, statistics and view-model helpers
    i18n/           zh-CN/en dictionaries, detection, translate
    models/         data interfaces and mood/tone maps
    services/       repositories, local media, mock AI, auth, seed
    utils/          dates, audio, media pickers, UI helpers
  typings/
design/             screenshots and test evidence (not packaged)
scripts/            asset generator, tests, DevTools E2E scripts
tests/              pure logic and localization tests
```

## Data and privacy

- Diary media is written to `${wx.env.USER_DATA_PATH}/remora-media/`.
- The app never calls `wx.uploadFile`, `wx.cloud`, `wx.request` or any external
  AI endpoint.
- Clearing WeChat storage, deleting Mini Program files or changing phones can
  remove diary content. There is no automatic backup in this version.
- See [PRIVACY_AND_SECURITY.md](PRIVACY_AND_SECURITY.md) and
  [LOCAL_STORAGE_DESIGN.md](LOCAL_STORAGE_DESIGN.md).

## Known limitations

- No cloud sync, backup, payments or real AI. Those rows are labelled as future
  work.
- Voice recording could not be verified in the simulator (the recorder either
  failed to start or produced no audio file); it needs real-device verification.
  Camera/album picker UI, video recording and full-screen native preview also
  need a real device.
- Demo media ships with the app as bundled local assets; user media is copied
  into persistent local storage.
- The native time picker itself follows the WeChat/system 24-hour UI even when
  the English display uses a 12-hour label.

# Remora — UI/UX Guidelines

## 1. Reference analysis

The layout began with the supplied **colour-coded study notes** reference; the
**current colour system follows the supplied GTD infographic**. The result is a
diary, not a copied infographic:

| Reference cue | Remora implementation |
|---|---|
| Light white page, white cards | `#FFFFFF` page, white cards, cool `#D3DCE6` hairlines |
| Three-colour editorial palette | Navy ink, bright yellow, orange and blue only |
| Big expressive headings with selected words highlighted | 44–52rpx navy headings; bright yellow marker under names/dates |
| Colour-coded section labels | Solid yellow/orange/blue pills with navy text |
| Friendly line illustrations | Local Icons8 utility and navigation icons + custom mood faces/illustrations |
| Generous spacing despite many colours | 28rpx outer padding, 20–30rpx card padding, clear vertical rhythm |
| A colour key with consistent meaning | Documented semantic mapping reused across Diary, Mood, Insights and Profile |
| Notebook details | Faint ruled writing area, tape motifs and sticky-note prompts |

The final palette follows the supplied GTD reference and the user's explicit
three-colour direction: **light white `#FFFFFF`**, navy ink `#0B2C50`, bright
yellow `#FFD020`, orange `#F88838` and blue `#4A9FF5` (pale blue `#C8E8FF` for
tints). Earlier green and red-orange accents were folded into blue and orange so
the whole app stays on those three accents. The result stays a usable diary, not
a static poster; decoration never reduces legibility.

## 2. Design principles

1. **Paper, not dashboard.** Warm surfaces, rounded cards and calm shadows.
2. **Colour carries meaning, labels carry clarity.** Never rely on colour alone.
3. **One accent per card.** Extra colours appear only as small chips/dots.
4. **Content first.** Diary pages and media get the majority of every screen.
5. **Soft depth.** 1rpx warm outlines, low-elevation shadows, no heavy floating.
6. **Friendly, not childish.** Hand-drawn accents are restrained; no emoji UI.
7. **Readable in two languages.** Test English wrapping and Chinese spacing.
8. **Comfortable on a narrow phone.** Design for small screens first, use safe
   areas and generous touch targets.

## 3. Colour system

Tokens live in `miniprogram/app.wxss`:

| Role | HEX | Soft tint | Deep text | Typical use |
|---|---|---|---|---|
| Navy ink | `#0B2C50` | `#E8EEF5` | `#0B2C50` | Text, icons, reflection |
| Bright yellow | `#FFD020` | `#FFF8D8` | `#0B2C50` | Primary CTA, dates, highlights |
| Orange | `#F88838` | `#FFF0E4` | `#9C4A12` | Important moments, profile accent |
| Blue | `#4A9FF5` | `#C8E8FF` | `#1B5E9E` | Media/info, insights accent |
| Light white | `#FFFFFF` | — | — | Page and card background |
| Muted | `#5A6B82` | — | — | Secondary text/metadata |
| Outline | `#D3DCE6` | — | — | Borders/dividers |
| Pale blue | `#C8E8FF` | — | — | Selected-date / info surfaces |

Legacy tone names (`rose`, `blue`, `green`, `lavender`, `yellow`, `teal`,
`peach`, `sky`, `blush`) remain in code, but their values resolve to this
three-colour palette: `teal`/`green` are blue, `lavender` is blue,
`peach`/`blush` are orange, `sky` is blue, `rose` is orange. Green and
red-orange no longer appear in the UI; they read as blue and orange.

### Mood → tone mapping

| Mood | Tone (current colour) | Why |
|---|---|---|
| happy | yellow | sunshine / milestone |
| excited | orange | high energy |
| calm | blue (teal alias) | steady, quiet |
| grateful | orange (rose alias) | warmth/heart |
| neutral | blue | everyday information |
| tired | pale blue (lavender alias) | low-energy, quiet |
| anxious | orange (peach alias) | unsettled alert |
| sad | blue (sky alias) | cool, quiet |
| frustrated | orange (blush alias) | friction/heat |

The icon itself carries the face/heart/scribble shape; the chip also shows the
localized mood label.

## 4. Typography

- System font stack only; no remote or packaged webfont dependency:
  `-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB",
  "Microsoft YaHei", "Helvetica Neue", Arial, sans-serif`.
- Display/masthead: 44–52rpx, weight 800, tight letter-spacing.
- Page/section title: 30–36rpx, weight 700.
- Card title: 27–34rpx, weight 700.
- Body: 25–29rpx, line-height 1.6–1.85.
- Metadata/captions: 19–22rpx, muted.
- Ribbons/overlines: 19–20rpx, 700, 1rpx tracking, uppercase (English only).
- Ruled diary text: 29rpx with 56rpx line-height to align with the rules.
- Long English labels must wrap; no fixed-height buttons that clip.
- Chinese text uses the same hierarchy; weights avoid artificially thin strokes.

## 5. Surfaces, cards and details

- Page background: flat bright white `#FFFFFF` everywhere; no tinted washes or
  dark panels.
- Section borders: 1rpx `#E4EAF1` hairlines under section headers, in the clean
  style of the supplied reference; white cards keep their `#D3DCE6` outline.
  The home header flows straight into the week strip with no dividing line.
- Cards: white, 1rpx `#D3DCE6` outline, 26–32rpx radius, navy-tinted shadow
  `0 8rpx 24rpx rgba(11,44,80,.09)`.
- Selected/featured card accents: a 6–8rpx coloured left bar or top tab.
- Ribbons: **solid** yellow/orange/blue pills with navy text, echoing the GTD
  section labels.
- Marker highlight: a bright-yellow two-stop background gradient behind a word
  (`.marker-yellow`), with pale-blue and pale-orange variants for other
  categories.
- Sticky-note elements: pale yellow/blue tints, slightly asymmetric radius, tiny
  "tape" rectangles on draft/recap cards.
- Ruled paper appears only in the editor and handwriting canvas, not every card.
- Dividers: 1rpx warm hairline or a 2rpx dashed line for softer separation.
- Illustrations: transparent PNGs derived from a consistent line-art source; used
  on empty states, welcome, AI and accent doodles.
- No texture images, no heavy drop shadows, no dark navy capsules.

## 6. Iconography and mood art

- **Brand wordmark:** a brush-lettered “Remora” with a white edge and a rough
  yellow swipe, matching the supplied *Atomic Habits* lettering reference. The
  header carries no fish or sparkle decoration. It is rendered locally to
  `miniprogram/assets/brand-wordmark.png` with Caveat Brush (OFL) by
  `scripts/build-wordmark.cjs`; the app ships only the PNG, with no runtime
  webfont. Font credit: `design/fonts/ATTRIBUTION.md`.
- **Utility icons:** Icons8 **Windows 11 Outline** (`fluency-systems-regular`),
  with the matching filled style for play/pause and the favourite heart. They
  are downloaded into `miniprogram/assets/icons/`, recoloured to Remora ink and
  tab accents, and never loaded remotely. Attribution appears in
  Profile → About and `design/icons8/ATTRIBUTION.md`.
- **Bottom navigation:** **Icons8 Windows 11** icons — `home` (Home),
  `compass` (Explore), `clipboard` (Journey) and `user-male-circle` (Profile).
  Idle icons use the regular outline style tinted grey `#7D8CA3`; active icons
  use the filled style tinted navy `#0B2C50`. Source list:
  `design/icons8/ATTRIBUTION.md`.
- **Mood icons:** nine custom **monochrome line faces** drawn to match the
  supplied emoji reference — circular ink outline, simple expressive features,
  transparent fill, 32px display size in a 3×3 grid. The soft-tinted tile and deep label
  carry the mood's colour; the faces stay navy like the rest of the icon set.
- **Illustrations/doodles:** Remora's custom notebook, sparkle, leaf, heart and
  fish art remain for empty states, welcome and accents.
- No emoji, no clip-art stickers, and no mixing of other utility icon styles.
- All icon and illustration files are local; no icon font or remote assets.

Mood concepts:

| Mood | Visual |
|---|---|
| Happy | open dot eyes, simple upward smile |
| Excited | open dot eyes, wide open grin |
| Calm | relaxed closed-eye arcs, small smile |
| Grateful | squinting `> <` eyes, warm smile |
| Neutral | dot eyes, straight mouth |
| Tired | closed droopy eyes, yawning oval mouth |
| Anxious | worried brows, dot eyes, frown, sweat drop |
| Sad | dot eyes, downturned frown |
| Frustrated | angled angry brows, dot eyes, frown |

## 7. Components

### Floating navigation (no bottom bar)

- The four-tab bottom menu bar was removed entirely (component and styles
  deleted).
- Home uses floating controls only, at the bottom-right: the yellow **+** FAB
  (`bottom: 36rpx + safe-area`) and the navy **Insights** pill beside it
  (`bottom: 48rpx + safe-area`). Tapping the avatar in the greeting row opens
  Profile. The Quick check-in sheet has a footer link “Explore mood history,
  breathing & companion” that closes the sheet and opens Wellbeing (Explore).
- Wellbeing, Insights and Profile pages use the shared `home-fab` component: a
  96rpx white circle at the bottom-left (`left: 28rpx`, `bottom: 36rpx +
  safe-area`) with the filled navy home icon, hairline border and soft shadow.
  Tapping it `reLaunch`es to the Home page.
- Roots use `reLaunch`; the native home button is hidden.
- Content keeps 280rpx bottom padding so floating controls never cover the last
  item.

### Home header

- Custom navigation bar (Diary page uses `navigationStyle: custom`): the brush
  “Remora” wordmark (300rpx wide) is centred at the top of the screen in the
  native title position, with status-bar and capsule-aware height from
  `getWindowInfo`/`getMenuButtonBoundingClientRect`. No native page title and
  no header search icon (search is in Profile → “Search diary”).
- Greeting row: large bold “Hi, {name}” (localized) on the left, circular avatar
  on the right; no tagline or marker highlight.
- Week strip: seven equal columns, weekday abbreviation above a circular date
  chip. Unselected chips are white with a faint border and soft shadow; the
  selected day is a solid yellow circle with a bold weekday label. No entry dots
  on the collapsed strip.
- “See all” sits bottom-right under the strip and expands the month.

### Calendar panel

- Collapsed: borderless week strip integrated into the header (above).
- Swipe left/right moves the week; tapping a chip selects that date.
- Expanded: white card with month title + chevron, Today chip, round arrow
  buttons, and a 42-cell Monday-first grid with faded adjacent months, dots,
  solid-yellow selected circle and “Back to the week”.
- Expanding emits an event so the home FAB can hide and not cover content.

### Mood selector

- 3×3 cards, 31.6% width, 148rpx tall.
- White unselected; selected uses the mood's soft tint, 2rpx tone border,
  coloured label and a short pop animation.
- Icon 64rpx (navy line face); label 22rpx.

### Diary card

- Soft duotone card: a subtle diagonal gradient background + matching border
  + coloured left accent bar and stamp dot, chosen per entry from a stable
  hash of its id (`palette: 0–5` in the view model), so a list never looks
  monotonous. The six pairings are honey/ink, powder-sky/orange,
  apricot/ink, mist/blue, butter/orange and sky/denim.
- Time/stamp, title, 3-line preview.
- Thumbnails: one large, two half-width, three thirds; `+N` overlay.
- Mood pill (keeps the mood's own tone), AI chip, favourite heart, media count
  chips, tags.
- Deleted label for recycle-list variants where used.

### Buttons

- Primary: bright yellow fill, navy high-contrast text, pill radius, 90rpx min.
- Secondary: white paper, outline, ink text.
- Accent: orange fill with navy text.
- Disabled: ~45% opacity, still readable.
- Touch feedback: subtle 0.98 scale, no bounce loops.

### Entry days

- No summary cards (Pages / Photos / This week), no “The pages of this day”
  overline and no entry-count chip.
- A date-only heading sits above the timeline with **no divider line**
  underneath: a small glowing yellow dot, then “Today · Tuesday, December 15”
  in 36rpx weight 800 navy with tight tracking (the highlighter marker was
  removed).
- At the right of that heading row — directly below “See all” — sits the
  animated sun character (same CSS sun: shaded sphere body, face, spinning
  rays, pulsing glow, floating tilt), scaled to 0.56 inside the header instead
  of floating at the bottom. It is shifted down (`translateY(46rpx)`, z-index
  5) so its lower edge overlaps the top-right rounded corner of the first
  entry card. Tapping it opens the Quick check-in sheet.
- Sun face motion (shared by both suns): eyes blink (`sunBlink`, 4.6s) and
  the smile flexes/widens (`sunMouth`, 3.2s) in addition to the ray spin, glow
  pulse and float.

### Empty states

- Diary home replaces the old empty-state panel with the **Check-in card**
  whenever the selected day has no pages; the summary cards and entry-day
  header are not rendered.
- Check-in card: a yellow-to-orange rounded card holding the prompt “How are
  you feeling right now?”, the supporting line, and a full-width local
  clouds/birds/hills/pines scene anchored to the bottom and clipped to the
  card’s rounded corners (no abrupt cut-off edge). There is no visible Check-in
  pill, no separate title row and no button above the card; tapping the card
  itself opens the Quick check-in sheet (not Wellbeing).
- Quick check-in sheet: tapping the card or pill plays `cardLift` on the yellow
  card (480ms) while a dimmed mask fades in and a white bottom sheet slides up
  (`sheetUp`, 420ms, 60ms delay, spring curve); closing plays `maskOut` /
  `sheetDown` (240ms). The sheet holds a drag handle, title, close button, the
  nine mood faces in one row — 72rpx circular chips with 50rpx face icons
  (selected face = pale-yellow ring + 1.08 scale pop) — a 25rpx selected-mood
  label / hint, a 200-character textarea for “what’s on your mind right now”,
  and an orange “Save check-in” pill disabled until a mood is chosen. Subtitle
  copy is 25rpx.
- Saving creates a journal entry for the selected date with the chosen mood and
  note (title = first line of the note, max 28 chars, or “Quick check-in”) via
  `journalRepo.create`, which also writes the linked mood check-in. The sheet
  slides away, Home refreshes into the summary + timeline, and “Check-in saved”
  confirms it.
- Sun: a larger 230rpx CSS-built sun (not part of the scene PNG) overlaps the
  card and crosses its right border into the page margin. It is shaded like a
  sphere — radial highlight top-left, deep orange rim, inner light/shadow and
  drop shadow — with eyes, cheeks and a smile. It animates continuously: the
  sun body floats and tilts, the eight rays spin slowly, and the warm glow
  pulses behind it (`sunFloat`, `sunSpin`, `sunPulse`).
- **Add-entry FAB:** the old “Add a new entry” card was turned into a floating
  button fixed in the bottom-right corner, always visible on Home (empty days
  and days with entries alike): 108rpx yellow circle with a white rim, navy
  plus glyph, soft orange shadow, sitting 28rpx from the right edge and
  `bottom: calc(36rpx + safe-area)`. It opens the editor for
  the selected date. The card’s subtitle and Thought/Gratitude/Mood/Note chips
  were removed with the card.
- **Insights FAB:** a navy pill sits immediately left of the + FAB, vertically
  centred with it (`right: 156rpx`, `bottom: calc(48rpx + safe-area)`, 84rpx
  tall): yellow Icons8 `pulse` icon + white bold “Insights” label (localized).
  Tapping it opens the Insights page (`reLaunch` to `/pages/insights/index`).
  Both floating controls are always visible on Home.
- On empty days the dashed box below the check-in card reads “No entries
  logged yet today” and “Tap the yellow + at the bottom-right whenever you
  want to capture a moment.” The added café collage was removed on request;
  the page keeps this dashed box as its last empty-state element. The old “More
  ways to pause” slider and centre nav + were removed earlier.
- **Auto quiet-space panel:** after the last real content (entries +
  local-note, or the dashed empty box + dashboard and floating controls, a
  zero-impact `#contentEnd` marker is measured with `createSelectorQuery`
  (`boundingClientRect` + `scrollOffset`) against `windowHeight`. Available
  height = `windowHeight − contentEndPageBottom − (160rpx + safe-area)`; when
  it is at least 230rpx (~115px), the page shows a centered quiet block that
  fills that height (~dynamic `quietHeight` px): a pale-yellow halo with an
  orange-outlined sun rising directly behind a symmetric, level-bottomed white
  cloud, short golden rays and small blue-gray “z z” at the top-right
  (`assets/illustrations/quiet-sky.png`, 200×150rpx display, built by
  `scripts/build-quiet-sky.cjs`) and the copy “Your space is quiet and safe.
  Take a slow breath whenever you’re ready.” (localized). The
  marker sits before the block, so showing it cannot re-trigger layout
  oscillation. It re-measures after every refresh with a 60ms and a 320ms
  pass (plus `onReady`), covering date change, return to Home, save, language
  switch and calendar expand/collapse.
- Other pages keep the notebook/heart illustration, 30–32rpx title, muted body,
  optional pill action and dashed border.

### Dialogs and sheets

- Native `wx.showModal` for confirmations, with deep orange confirm colour
  for destructive actions.
- Search filters use a rounded bottom sheet with a dim mask, date pills, mood
  chips, media chips, favourite switch and sticky apply/reset actions.
- Recording/breathing overlays use a centred paper card with dim mask.

## 8. Layout and spacing

- Page padding: 28rpx sides; 24rpx top; bottom padding for the bottom nav.
- Vertical rhythm: 14–20rpx inside groups, 24–36rpx between sections.
- Radii: 16–22rpx small controls, 26–32rpx cards, 999rpx pills.
- Shadows: two soft levels only.
- One-column content; two-column stats; three-column mood/calendar cells.
- Home no longer uses summary cards; the Insights stat-card grid, the
  recurring-themes card and “On this day” were also removed.
- **Insights redesign (schedule style):** white page with a small muted
  overline (“My Insights”), a 52rpx weight-800 month title (tappable native
  month picker), and on the right a 68rpx orange rounded-square **+** button
  (white plus, opens the editor for today) followed by the two 68rpx circular
  arrow buttons. No calendar grid is shown on Insights.
- Everything below the header follows the selected month: **Statistics**
  (weeks W1…W5/W6 of the month, mood-tinted bars, month label on the right),
  **Mood notes** (dominant mood + chips, no month label), **This month’s
  little recap** (entries / photos / favourites, no month label) and **Saved
  with a heart** (only favourites dated in that month). The month label is
  repeated only on the Statistics card; otherwise it appears in the header.
- The “Recent pages” list, bottom-right **+** FAB and all ribbons/tape were
  removed; cards are clean white with plain bold titles. The circular Home FAB
  stays bottom-left.
- Media grids adapt 1/2/3 columns by count.
- Tables are not used.
- Safe-area insets respected on fixed nav/save/input bars.

## 9. Motion

- 120–260ms ease transitions; active states press down slightly.
- Calendar month panel slides/fades in.
- Mood selection pops once.
- AI processing uses a small blue/navy spinner.
- Breathing circle scales over 3.8s per phase.
- Typing indicator uses three bouncing dots.
- Reduced-motion media query disables the main entrance animations and slows
  the spinner.
- No parallax, confetti, or continuous decorative animation.

## 10. Localization and responsive checks

- Tested English (12-hour display) and Simplified Chinese (24-hour display).
- Chinese UI with English demo content demonstrates content independence.
- Long English menu rows wrap; summary labels are short.
- Native time picker remains 24-hour; the adjacent label is localized.
- The bottom nav and save bars account for the home indicator.
- Buttons have minimum 66–94rpx heights; important tap targets are ≥76rpx.
- Icons8 icons were checked at 32–96rpx against tone chips and dark
  media overlays; the white play mark remains visible on the video badge.

## 11. Accessibility

- Navy ink on white/soft tints for contrast; pale tints are never used for
  body text.
- Mood/color meaning is duplicated with labels/icons.
- `aria-role`/`aria-label` on key icon-only controls and nav items.
- Touch targets spaced; destructive actions confirmed.
- Illustrations are decorative, not the only carrier of information.
- Text remains selectable on body/refined/AI output.
- Error feedback is textual, not colour-only.

## 12. Do / don't

**Do**

- Keep the light-white background + white card system on every screen.
- Use one accent per card and reserve extra colours for labels/dots.
- Keep diary content dominant over summaries and decoration.
- Use the same mood palette in charts, chips and icons.
- Verify both languages on a small viewport.

**Don't**

- Reintroduce a dark navy dashboard, dark hero panels or a dark capsule tab bar.
- Use emoji as mood/navigation icons.
- Copy the study-notes or GTD infographic content; use only its visual language.
- Add random stickers, heavy textures or non-stop animations.
- Use pale tint text for long copy.
- Hardcode user-facing strings in WXML.

## 13. Visual evidence

Screenshots are kept outside the package:

- `design/theme-v2/` — current GTD-themed UI: home, expanded calendar,
  profile, editor, detail, wellbeing, insights, search, recycle, welcome,
  privacy.
- `design/icons8-final-ui/` — pre-GTD-theme icon/colour screenshots.
- `design/icons8-final.png` — the complete local icon sheet with filenames.
- `design/screens/`, `design/e2e/`, `design/final/` — earlier functional/visual
  evidence; icon and colour styling differ there.

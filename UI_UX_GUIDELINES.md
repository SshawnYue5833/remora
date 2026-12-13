# Remora — UI/UX Guidelines

## 1. Reference analysis

The supplied **colour-coded study notes** image is the visual source of truth.
The following cues were translated into a diary, not copied as an infographic:

| Reference cue | Remora implementation |
|---|---|
| Warm cream page, white paper cards | `#FFFDF8` page, white cards, warm-grey hairline borders |
| Bright pastel palette with stable meanings | Rose, sky, leaf, apricot, lavender, butter, teal tokens |
| Big expressive headings with selected words highlighted | 44–52rpx ink headings; marker-gradient highlight under names/phrases |
| Hand-drawn section labels, ribbons and tabs | Pastel ribbon pills, card tabs, sticky-note prompts, dashed accents |
| Friendly line illustrations | Locally rendered PNGs generated from a coherent hand-drawn SVG source set |
| Generous spacing despite many colours | 28rpx outer padding, 20–30rpx card padding, clear vertical rhythm |
| A colour key with consistent meaning | Documented semantic mapping reused across Diary, Mood, Insights and Profile |
| Notebook details | Faint ruled writing area, spiral/tape motifs on selected cards, small doodles |

The result must stay a usable diary, not a static poster or school worksheet.
Decoration never reduces content width or legibility.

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
| Rose pink | `#F28BA8` | `#FDE7EC` | `#B94C6B` | Emotion, favourite, primary CTA |
| Sky blue | `#78CBE2` | `#E6F6FB` | `#2F839B` | Photos/media, key info, selected controls |
| Leaf green | `#91C978` | `#EDF7E8` | `#4F7F3B` | Positive/completed, wellbeing tab |
| Apricot orange | `#F4A64A` | `#FDF0DF` | `#A96114` | Important moments, insights tab |
| Lavender | `#A98BD2` | `#F2EBFA` | `#6D4F99` | AI/reflection, profile tab, prompts |
| Butter yellow | `#F5D65E` | `#FEF8DC` | `#8C7510` | Dates, milestones, sticky notes |
| Teal | `#65C8BE` | `#E3F6F3` | `#267D74` | Voice/audio, breathing, labels |
| Peach | `#F3B37C` | `#FDEBDB` | `#A65C1E` | Anxious tone |
| Deeper sky | `#6FA9D8` | `#E5F0FA` | `#356C99` | Sad tone |
| Blush | `#E58BA8` | `#FAE3EA` | `#A94A68` | Frustrated tone |
| Paper | `#FFFDF8` | — | — | Page background |
| Card | `#FFFFFF` | — | — | Content surfaces |
| Ink | `#292B36` | — | — | Primary text/icons |
| Muted | `#777783` | — | — | Secondary text/metadata |
| Outline | `#E8E3DC` | — | — | Borders/dividers |

### Mood → tone mapping

| Mood | Tone | Why |
|---|---|---|
| happy | yellow | sunshine / milestone |
| excited | orange | high energy |
| calm | teal | steady, cool |
| grateful | rose | warmth/heart |
| neutral | blue | everyday information |
| tired | lavender | low-energy, dreamy |
| anxious | peach | a warm, unsettled alert |
| sad | deeper sky | cool, quiet |
| frustrated | blush | friction/heat |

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

- Page background: warm `#FFFDF8` with a very soft radial wash (rose/yellow) for
  life; no dark panels.
- Cards: white, 1rpx `#E8E3DC` outline, 26–32rpx radius, shadow
  `0 8rpx 28rpx rgba(41,43,54,.06)`.
- Selected/featured card accents: a 6–8rpx coloured left bar or top tab.
- Ribbons: pill with soft tint, coloured border, deep coloured text.
- Marker highlight: a two-stop background gradient behind a word, not a solid
  block (`.marker-rose`, `.marker-yellow`, `.marker-blue`, `.marker-green`).
- Sticky-note elements: yellow/lavender tints, slightly asymmetric radius, tiny
  "tape" rectangles on draft/recap cards.
- Ruled paper appears only in the editor and handwriting canvas, not every card.
- Dividers: 1rpx warm hairline or a 2rpx dashed line for softer separation.
- Illustrations: transparent PNGs derived from a consistent line-art source; used
  on empty states, welcome, AI and accent doodles.
- No texture images, no heavy drop shadows, no dark navy capsules.

## 6. Iconography and mood art

- **Utility icons:** Icons8 **Windows 11 Outline** (`fluency-systems-regular`),
  with the matching filled style for play/pause and the favourite heart. They
  are downloaded into `miniprogram/assets/icons/`, recoloured to Remora ink and
  tab accents, and never loaded remotely. Attribution appears in
  Profile → About and `design/icons8/ATTRIBUTION.md`.
- Navigation icons have a dark idle state and an accent-coloured active state
  (rose/green/orange/lavender), while active tabs also use a soft tinted pill.
- **Mood icons:** Remora's custom 9-icon family (generated from hand-drawn SVG
  sources): pastel fill, dark rounded outlines, simple expressive features,
  32px display size in a 3×3 grid.
- **Illustrations/doodles:** Remora's custom notebook, sparkle, leaf, heart and
  fish art remain for empty states, welcome and accents.
- No emoji, no clip-art stickers, and no mixing of other utility icon styles.
- All icon and illustration files are local; no icon font or remote assets.

Mood concepts:

| Mood | Visual |
|---|---|
| Happy | smiling face, closed happy eyes, cheek blush |
| Excited | bright face, sparkles, open smile |
| Calm | relaxed closed eyes, small smile, leaf accent |
| Grateful | heart with a gentle face |
| Neutral | simple neutral face |
| Tired | sleepy eyes, small mouth, zzz marks |
| Anxious | worried brows, wavy mouth, sweat drop |
| Sad | downturned mouth, tear |
| Frustrated | angled brows, squiggle mouth |

## 7. Components

### Bottom navigation

- Fixed white rounded bar, 1rpx outline, soft shadow, 22rpx side margins.
- Four equal items, line icons + 20rpx labels.
- Active item: pastel tinted pill + deep accent label + accent icon.
- Roots use `reLaunch`; the native home button is hidden.
- Safe-area padding; content reserves 280–300rpx at the bottom.

### Calendar panel

- White card, month title + chevron, Today chip, round arrow buttons.
- Week strip: 7 equal cells, weekday + date, pastel selected pill, entry dot.
- Swipe left/right and arrow navigation move the week.
- Expanded month: 42-cell Monday-first grid, faded adjacent months, dots, Today
  outline, selected pill, “Back to the week”.
- Expanding emits an event so the home FAB can hide and not cover content.

### Mood selector

- 3×3 cards, 31.6% width, 148rpx tall.
- White unselected; selected uses the mood's soft tint, 2rpx tone border,
  coloured label and a short pop animation.
- Icon 76rpx; label 22rpx.

### Diary card

- White card, left tone bar, time/stamp, title, 3-line preview.
- Thumbnails: one large, two half-width, three thirds; `+N` overlay.
- Mood pill, AI chip, favourite heart, media count chips, tags.
- Deleted label for recycle-list variants where used.

### Buttons

- Primary: pastel accent fill, dark high-contrast text, pill radius, 90rpx min.
- Secondary: white paper, outline, ink text.
- Accent: butter/apricot fill with ink text.
- Disabled: ~45% opacity, still readable.
- Touch feedback: subtle 0.98 scale, no bounce loops.

### Empty states

- Notebook/heart illustration, 30–32rpx title, muted body, optional pill action.
- Dashed pastel border, never a blank white void.

### Dialogs and sheets

- Native `wx.showModal` for confirmations, with rose confirm colour for
  destructive actions.
- Search filters use a rounded bottom sheet with a dim mask, date pills, mood
  chips, media chips, favourite switch and sticky apply/reset actions.
- Recording/breathing overlays use a centred paper card with dim mask.

## 8. Layout and spacing

- Page padding: 28rpx sides; 24rpx top; bottom padding for nav + FAB.
- Vertical rhythm: 14–20rpx inside groups, 24–36rpx between sections.
- Radii: 16–22rpx small controls, 26–32rpx cards, 999rpx pills.
- Shadows: two soft levels only.
- One-column content; two-column stats; three-column mood/calendar cells.
- Summary cards: 3 across at 31.8% width with 20rpx labels.
- Summary icon tiles are **81rpx** (48rpx glyph) and Insights stat tiles **72rpx**
  (42rpx glyph) — 1.5× the earlier size — pinned to the **top-right** of each
  card, with the value and label below on the left.
- Media grids adapt 1/2/3 columns by count.
- Tables are not used.
- Safe-area insets respected on fixed nav/save/input bars.

## 9. Motion

- 120–260ms ease transitions; active states press down slightly.
- Calendar month panel slides/fades in.
- Mood selection pops once.
- AI processing uses a small lavender spinner.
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
- Icons8 utility icons were checked at 32–96rpx against pastel chips and dark
  media overlays; the white play mark remains visible on the video badge.

## 11. Accessibility

- Dark ink on pastel/white for contrast; pale colours are never used for body
  text.
- Mood/color meaning is duplicated with labels/icons.
- `aria-role`/`aria-label` on key icon-only controls and nav items.
- Touch targets spaced; destructive actions confirmed.
- Illustrations are decorative, not the only carrier of information.
- Text remains selectable on body/refined/AI output.
- Error feedback is textual, not colour-only.

## 12. Do / don't

**Do**

- Keep the cream paper + white card system on every screen.
- Use one accent per card and reserve extra colours for labels/dots.
- Keep diary content dominant over summaries and decoration.
- Use the same mood palette in charts, chips and icons.
- Verify both languages on a small viewport.

**Don't**

- Reintroduce a dark navy dashboard, dark hero panels or a dark capsule tab bar.
- Use emoji as mood/navigation icons.
- Copy the study-notes biology content or reproduce it as an infographic.
- Add random stickers, heavy textures or non-stop animations.
- Use pale pastel text for long copy.
- Hardcode user-facing strings in WXML.

## 13. Visual evidence

Screenshots are kept outside the package:

- `design/icons8-final-ui/` — current icon set: home, expanded calendar,
  profile, editor tools, detail, wellbeing, insights, search, recycle,
  companion, handwriting, welcome, privacy.
- `design/icons8-final.png` — the complete local icon sheet with filenames.
- `design/screens/` — early page tour before the icon replacement.
- `design/e2e/` and `design/final/` — functional/visual evidence from earlier
  builds; icon styling may differ there.

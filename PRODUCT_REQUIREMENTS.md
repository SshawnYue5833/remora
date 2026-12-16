# Remora — Product Requirements

## 1. Product positioning

Remora is a personal multimedia diary for WeChat. It is a calm, colourful,
paper-inspired place to capture ordinary days with text, photos, video, voice
and handwriting, to note how a day felt, and to revisit patterns over time.

It is **not** a clinical mental-health product, an admin dashboard, a note-taking
utility or a social network. Wellbeing features support reflection; they do not
diagnose or treat anything.

- **Platform:** native WeChat Mini Program.
- **Primary identity:** lifestyle multimedia diary.
- **Tone:** personal, warm, modern, a little hand-made, easy to scan.
- **Core promise:** everything stays on the device.

## 2. Target experience

The user should feel like they are opening a beautifully organised notebook:

- light white background and crisp white cards with navy ink;
- three-colour GTD palette with stable meaning (yellow dates/primary,
  orange emotion/important, blue media/info, navy reflection);
- solid colour-coded section labels, marker strokes, sticky notes and small
  illustrations;
- no bottom menu bar: floating controls instead — + and Insights at Home
  bottom-right, a circular Home button at bottom-left on Wellbeing, Insights
  and Profile;
- generous spacing and a clear content hierarchy on narrow screens.

## 3. Functional requirements

### 3.1 Diary home

- Custom top navigation bar with the Remora wordmark centred in the native
  title position (no header search icon; search is reachable from Profile);
  large bold “Hi, {name}” greeting
  with the circular avatar on the right.
- Borderless seven-day calendar strip of circular date chips, Monday-first,
  weekday labels above, selected day solid yellow; swipe support.
- “See all” expands the month card with month/year label, Today shortcut,
  previous/next controls and a six-row grid with entry dots and selection state.
- Tapping a date updates the timeline immediately.
- When the selected day has pages: a date-only section heading (yellow dot +
  36rpx bold navy date, no highlighter, no divider line) followed by the
  timeline — no summary cards, overline or count chip. Entry cards use varied
  soft duotone palettes (background gradient, border and accent picked
  deterministically from the entry id). An animated sun character at the right
  of the heading row (below “See all”) overlaps the first card's top-right
  corner, blinks, moves its mouth, spins its rays and floats; tapping it opens
  the Quick check-in sheet.
- Timeline of pages for the selected day, newest first.
- Each card can show time, title, preview, mood, favourite, AI badge and media
  thumbnails/indicators.
- Draft continuation card when an unsaved new page exists.
- When the selected day has no pages: the entry-day header and old empty-state
  panel are hidden; a check-in card (prompt and full-width bottom landscape
  illustration) is shown instead. Tapping the card animates it and slides up a
  Quick check-in sheet with nine mood faces, a short free-text box
  and Save; saving creates an entry (mood + note) for the selected date,
  records the linked mood check-in and refreshes Home.
  followed by a dashed “No entries logged yet today” box. When the selected
  day has no or only a few entries and the remaining vertical space below the
  content is at least ~115px, an auto-measured quiet-space panel fills it with
  a cloud/sun illustration and the note “Your space is quiet and safe. Take a
  slow breath whenever you’re ready.” (hidden once content fills the screen).
  A floating yellow
  **+** button is fixed in the bottom-right corner of Home at all times and
  opens the editor for the selected date; a navy **Insights** pill with a
  yellow pulse icon sits beside it and opens the Insights page.
- Prominent New action, hidden while the month grid is expanded.
- Refresh on return from editor/detail; selected date persists across tabs.

### 3.2 Create / edit

- Allowed without a title; content must have text or media.
- Date and time pickers, title, ruled body area.
- Mood selection (nine moods), intensity, clear-mood.
- Favourite toggle, tags, location.
- Photos (album/camera, multiple), video (album/camera, up to 15 s),
  voice recording, handwriting canvas.
- Speech-to-text is available as an explicit local demo action.
- Draft autosave for new pages; unsaved-edit warning for existing pages.
- Media removal is confirmed; files are deleted only when the page is saved.
- AI analysis is preserved across edits and becomes visibly outdated.

### 3.3 Detail

- Date/time, mood, AI badge, title, body, location, tags.
- Photo/handwriting gallery, video player, audio playback, missing-media states.
- Favourite, edit, recycle-bin actions.
- Manually triggered “Generate AI insights”, with processing/success/failure
  states.
- Original body is never overwritten automatically; refined text requires an
  explicit confirmation.
- Suggested mood is informational only and never applies itself.
- Outdated-analysis notice after any edit.

### 3.4 Mood and wellbeing

- Nine moods: happy, excited, calm, grateful, neutral, tired, anxious, sad,
  frustrated.
- Check-ins with intensity 1–5, multiple per day.
- Today's records and mood history.
- Weekly chart coloured by dominant mood; mood mix chips.
- Reflection prompts for morning, evening and gratitude that open a prefilled
  editor.
- 4-4-4-4 breathing exercise with animated circle, phases, timer and finish.
- Entry moods and check-ins are stored separately from AI suggestions.
- No medical claims.

### 3.5 AI companion

- Local, deterministic demo conversation.
- Empathetic replies, a reflective follow-up, keyword-aware categories.
- Follows the user's message language when detectable.
- Disclaimer: demo companion, not a therapist or medical service.
- Conversation history persisted locally; clear history with confirmation.

### 3.6 Insights

- Schedule-style header: small “My Insights” overline, large month title
  (tappable month picker) and an orange rounded-square **+** button followed
  by two round previous/next arrows. There is no calendar grid in Insights.
- Everything below the header follows the selected month:
  - **Statistics** card: title “Statistics”, selected month label on the right,
    and one bar per week of that month (W1…W5/W6, count + height, mood-tinted).
  - **Mood notes** card: most-felt mood and mood chips for that month (no month
    label inside).
  - **This month’s little recap** card: entries, photos and favourites for that
    month (no month label inside).
  - **Saved with a heart** list: favourite pages dated within that month (or
    hidden when there are none).
- Only the Statistics card repeats the month label; the month itself appears
  in the header.
- The orange **+** button now lives in the header next to the arrows and opens
  the editor for today; the floating Home button sits bottom-left.
- The “Recent pages” list, four stat cards, recurring-themes card and “On this
  day” section were removed. Descriptive only; no speculative psychological
  conclusions.

### 3.7 Search

- Offline search of titles, body text, tags and dates.
- Filters: mood, media type, favourites, date range.
- Filter sheet with reset/apply.
- Results display date and time.
- No automatic translation of diary content.

### 3.8 Recycle bin

- Soft deletion with 30-day retention.
- Restore with missing-media verification.
- Permanent deletion with confirmation and local-media cleanup.
- Automatic purge of expired pages on app launch.
- Empty state.

### 3.9 Profile and settings

- Name edit, entry/photo/favourite stats.
- Language selector: **简体中文**, then **English** (exactly two options).
- AI response language: follow page, Simplified Chinese, English.
- Daily-reminder preference stored locally (not yet delivered).
- Privacy & local storage page, storage usage, recycle bin.
- Search shortcut, copy-all-pages-as-text export.
- Reset demo data with warning.
- Future cloud sync and Remora Plus placeholders, clearly marked.
- Logout (local session only; pages remain on device).

### 3.10 Welcome / auth

- First launch auto-creates the demo session and opens the diary.
- Welcome screen after logout with three promises, Enter action and the two
  language chips in the required order.
- No real account, token or backend.

## 4. Localization requirements

- Exactly `zh-CN` and `en`.
- On first launch detect WeChat/system language; use `zh-CN` for Chinese,
  `en` for English, and `zh-CN` for anything else.
- Persist the choice; a manual choice always wins and is never overwritten by
  detection.
- Switching updates navigation, titles, buttons, dialogs, errors, empty states,
  calendar labels, mood labels, charts and dates immediately.
- Existing diary content is never translated or modified.
- Date/time/number/storage formatting is locale-aware.
- No Japanese dictionary, option, test or placeholder.

## 5. Local data and privacy requirements

- All photos, videos, voice notes and handwriting must be stored locally.
- Temporary Mini Program paths must be copied to persistent user data before
  being referenced.
- Never upload diary media; never use cloud media storage; never call external
  AI.
- Clearly explain local-storage limits in the app and docs.
- Confirm destructive actions; keep soft-deleted media until permanent deletion.
- Handle missing files, permission denial, storage errors and quota failures with
  localized messages.

## 6. Demo data requirements

- Demo user and session.
- 22 seeded pages, including pages on the last 14 days, multiple pages on some
  days, pages from a year ago, and two soft-deleted pages.
- Photos, one video, one local voice note and one handwriting image.
- Multiple moods, intensities, favourite pages, completed AI analyses, one
  outdated analysis and several pages without AI.
- Mood history including extra check-ins on days without pages.
- Bundled demo media stays local; the voice note is generated into user storage
  at seed time.
- Reset Demo Data restores the same seed.

## 7. Out of scope for this MVP

- Real authentication or accounts.
- Backend, cloud sync, backups, cross-device transfer.
- Real AI or speech-recognition services.
- Payments/subscriptions.
- Japanese localization.
- Social sharing, comments, followers.
- Medical or diagnostic claims.

## 8. Definition of done — status

| Area | Status |
|---|---|
| Native Mini Program, TypeScript, WXML/WXSS | Done |
| Light-white + yellow/orange/blue GTD palette across all screens | Done |
| Four custom tabs + safe-area navigation | Done |
| Calendar (week, month, swipe, Today) | Done |
| Create/edit/detail/drafts | Done |
| Photos, video, voice, handwriting, STT demo | Implemented; media picker UI and voice need real-device verification |
| Local-only storage, no upload APIs | Done and statically verified |
| Manual AI, original protection, outdated state | Done |
| Mood, wellbeing, breathing, companion | Done |
| Insights, search, recycle bin | Done |
| zh-CN + en, order, detection, persistence | Done and E2E verified |
| Docs, unit/static/E2E tests | Done; see TESTING.md |
| Real-device camera/mic validation | Not performed — listed as remaining |

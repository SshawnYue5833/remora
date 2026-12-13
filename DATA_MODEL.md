# Remora — Data Model

All data is plain JSON-compatible objects stored through
`wx.setStorageSync` / `wx.getStorageSync`. Media bytes live in the local file
system; entries store only metadata and references.

## 1. Types

### JournalEntry

```ts
interface JournalEntry {
  id: string
  title: string
  body: string
  date: string                 // local YYYY-MM-DD
  createdAt: number            // diary timestamp (date + chosen time)
  updatedAt: number
  moodId?: MoodId
  moodIntensity?: number       // 1..5
  location?: string
  tags: string[]
  favorite: boolean
  media: MediaItem[]
  ai?: AIAnalysis
  deletedAt?: number           // soft-delete timestamp
}
```

Rules:

- `date` is the page's calendar day; sorting within a day uses `createdAt`.
- Editing the date/time recomputes `createdAt` and bumps `updatedAt`.
- Soft delete sets `deletedAt`; restore clears it.
- AI content remains separate in `ai`; `updatedAt` is the outdated-analysis
  clock.
- A page is valid with empty title/body if it has media.

### MediaItem

```ts
type MediaType = 'photo' | 'video' | 'audio' | 'handwriting'

interface MediaItem {
  id: string
  type: MediaType
  path: string                 // /assets/... or wxfile://...
  storage: 'bundled' | 'local'
  thumbPath?: string
  durationMs?: number
  width?: number
  height?: number
  size?: number
  transcript?: string          // mock STT output
  createdAt: number
}
```

- `bundled` demo media uses package paths and is never deleted.
- `local` user media lives under `${USER_DATA_PATH}/remora-media/` and is
  removable.
- `thumbPath` for videos is a copied local image when the picker supplies one.
- `transcript`, when present, is an explicitly labelled demo transcript.

### AIAnalysis

```ts
interface AIAnalysis {
  status: 'completed'
  language: 'zh-CN' | 'en'
  summary: string
  refinedText: string
  suggestedMood?: MoodId
  topics: string[]
  keyEvents: string[]
  reflectionQuestions: string[]
  suggestion: string
  createdAt: number
  entryUpdatedAt: number       // entry.updatedAt when generated
}
```

Outdated rule:

```ts
outdated = analysis.entryUpdatedAt !== entry.updatedAt
```

- `entryUpdatedAt` is frozen when analysis is generated.
- Any save/edit bumps `entry.updatedAt`, so the reflection becomes outdated.
- Applying refined text also bumps `updatedAt`, so the reflection is marked
  outdated after the explicit apply.
- `suggestedMood` is never written into `entry.moodId` automatically.

### MoodRecord

```ts
interface MoodRecord {
  id: string
  moodId: MoodId
  intensity: number            // 1..5
  source: 'manual' | 'ai'
  date: string                 // local YYYY-MM-DD
  recordedAt: number
  entryId?: string             // present when derived from an entry
}
```

- Entry moods are mirrored into a record with id `mood-<entryId>` when saved.
- Deleting an entry removes its mirrored record; restoring recreates it.
- Check-ins have no `entryId` and remain independent.
- AI suggestions are never stored as records in this MVP.

### Mood identity and tone

| id | EN | 中文 | tone | icon |
|---|---|---|---|---|
| happy | Happy | 开心 | yellow | `assets/moods/happy.png` |
| excited | Excited | 兴奋 | orange | `excited.png` |
| calm | Calm | 平静 | teal | `calm.png` |
| grateful | Grateful | 感恩 | rose | `grateful.png` |
| neutral | Neutral | 平常 | blue | `neutral.png` |
| tired | Tired | 疲惫 | lavender | `tired.png` |
| anxious | Anxious | 焦虑 | peach | `anxious.png` |
| sad | Sad | 难过 | sky | `sad.png` |
| frustrated | Frustrated | 沮丧 | blush | `frustrated.png` |

The tone drives chips, card accents and chart colour; labels accompany colour so
meaning never depends on colour alone.

### UserProfile / session

```ts
interface UserProfile { id: string; name: string; createdAt: number }
// session: { userId, loginAt }
```

- Demo user id: `demo-user`.
- Seed name: `Mia` (English seed) or `小满` (Chinese seed).
- `loggedOut` is a separate boolean flag; logging out keeps all diary data.

### AppSettings

```ts
interface AppSettings {
  language: 'zh-CN' | 'en' | null
  notifications: boolean
  aiLanguage: 'auto' | 'zh-CN' | 'en'
  seeded: boolean
  version: 1
}
```

- `language: null` means “not manually chosen yet”; first launch writes the
  detected language.
- `notifications` is a local preference only in this version.
- `seeded` prevents reseeding after the user edits/deletes demo pages.
- Reset demo data clears content, keeps language/AI/notification settings and
  reseeds.

### JournalDraft

```ts
interface JournalDraft {
  title: string
  body: string
  date: string
  time: string
  moodId?: MoodId
  moodIntensity?: number
  location?: string
  tags: string[]
  favorite: boolean
  media: MediaItem[]
  updatedAt: number
}
```

One draft is stored at a time, only for new pages. It is restored with
`editor?draft=1` and cleared on save/discard.

### ChatMessage

```ts
interface ChatMessage {
  id: string
  role: 'user' | 'companion'
  text: string
  createdAt: number
}
```

## 2. Storage keys

| Key | Value |
|---|---|
| `remora.v1.entries` | `JournalEntry[]` |
| `remora.v1.moods` | `MoodRecord[]` |
| `remora.v1.settings` | `AppSettings` |
| `remora.v1.user` | `UserProfile` |
| `remora.v1.session` | `{ userId, loginAt }` |
| `remora.v1.loggedOut` | boolean |
| `remora.v1.draft` | `JournalDraft` |
| `remora.v1.chat` | `ChatMessage[]` |

Media files: `${wx.env.USER_DATA_PATH}/remora-media/<id>.<ext>`.
The demo voice note is generated at seed time as `demo-voice.wav`.

## 3. Date conventions

- All diary dates are local `YYYY-MM-DD` strings, never UTC ISO timestamps.
- `createdAt`/`updatedAt`/`recordedAt`/`deletedAt` are local epoch milliseconds.
- Weeks are Monday-first; month grids are always 42 Monday-first cells.
- English uses 12-hour display times; Chinese uses 24-hour display times.
- Duration is `m:ss` or `h:mm:ss`.
- Storage sizes are B/KB/MB/GB.

## 4. Search model

```ts
interface SearchFilters {
  query: string
  mood?: MoodId
  favoriteOnly?: boolean
  mediaTypes?: MediaType[]
  from?: string
  to?: string
}
```

Search is case-insensitive over title, body, tags and the date key, and excludes
soft-deleted entries. It never translates diary content.

## 5. Demo seed

The seed is generated relative to the day of first launch:

- 22 entries total, 20 active + 2 soft-deleted.
- Entries on the last 14 days (multiple on several days), two pages from a year
  ago for “On this day”, and entries spread over the last three weeks.
- Today: three pages (morning, lunch, evening); additional multi-page days.
- Photos: sunset, café, garden, sea, city, desk, picnic, handwritten page.
- One video (`picnic-video.mp4`) attached with a poster.
- One generated local WAV voice note.
- One handwriting image.
- Eight completed demo analyses, including one deliberately outdated.
- Favourite pages, tags, locations absent/present as appropriate.
- Mood records for every active entry mood plus extra check-ins on days without
  pages.
- Two recycled pages, deleted 2 and 8 days ago.
- Demo user; no draft or chat.

Seed ids are stable (`seed-01`…`seed-22`) so tests and docs can reference them.

## 6. Deletion and retention

| Action | Entry | Media | Mood record | Recoverable |
|---|---|---|---|---|
| Remove media in editor + save | Media removed | Local file deleted | Unchanged | No |
| Soft delete entry | `deletedAt` set | Kept | Removed | Yes, 30 days |
| Restore entry | `deletedAt` cleared | Kept; missing counted | Recreated | — |
| Permanent delete | Removed | Local files deleted; bundled kept | Removed | No |
| Expired recycle purge at launch | Removed | Local files deleted | Removed | No |
| Reset demo | All entries removed/reseeded | Media dir cleared; demo audio regenerated | Reseeded | Demo only |

`RECYCLE_RETENTION_DAYS = 30`.

## 7. Validation and invariants

- Mood intensity is clamped to 1–5.
- Tags are trimmed, de-duplicated and stripped of a leading `#` when added.
- Media ids are unique; local paths are unique per import.
- Analysis is stored only through `saveAnalysis`, never as part of the entry body.
- Original text is only overwritten by the explicit refined-text confirmation.
- Bundled media paths are never unlinked.
- `storage: 'local'` is required for files that may be removed.

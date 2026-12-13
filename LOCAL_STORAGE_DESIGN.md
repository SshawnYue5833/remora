# Remora — Local Storage Design

## 1. Principles

1. **Local-first.** The diary is usable offline; the core app makes no network
   requests.
2. **Media is copied, not referenced.** Temporary picker/recorder paths are
   copied into persistent Mini Program user data before they are saved.
3. **No uploads.** No diary text, photo, video, audio, handwriting, mood or AI
   content leaves the device.
4. **Deletion is deliberate.** Soft delete keeps files recoverable; permanent
   deletion removes the local bytes.
5. **Missing files are a normal state.** A deleted/cleared file must never crash
   the app.

## 2. Where data lives

| Data | Location |
|---|---|
| Entry JSON, moods, settings, user, session, draft, chat | WeChat local storage (`wx.setStorageSync`) |
| User media | `${wx.env.USER_DATA_PATH}/remora-media/` |
| Demo media | Packaged under `miniprogram/assets/demo/` |
| Demo voice note | Generated into `remora-media/demo-voice.wav` at seed time |

Storage keys are listed in [DATA_MODEL.md](DATA_MODEL.md). Metadata and media
are intentionally separate: JSON records survive independently of file bytes,
and missing files can be detected.

## 3. Media import pipeline

```
wx.chooseMedia / wx.getRecorderManager / wx.canvasToTempFilePath
        │  temporary path
        ▼
ensure remora-media directory exists (mkdirSync recursive)
        │
        ▼
fs.copyFile({ srcPath: temp, destPath: `${dir}/${id}.${ext}` })
        │
        ▼
fs.statSync → size
        │
        ▼
MediaItem { id, type, path, storage: 'local', size, durationMs… }
        │
        ▼
Append to entry/draft media and later persist in the entry JSON
```

- Extensions are taken from the temporary path, with per-type fallbacks
  (`photo: jpg`, `video: mp4`, `audio: mp3`, `handwriting: png`).
- File names use a timestamp+counter id; user file names are never trusted.
- Video poster thumbnails from the picker are copied with `copyToMedia()` and
  stored in `thumbPath`.
- Handwriting is exported at 2× pixel density and copied as PNG.
- Recording uses `mp3`, 16 kHz, mono, 48 kbps, max 60 s.
- The copy completes before the UI shows the item; failures show a localized
  toast and do not corrupt the entry.

## 4. Bundled demo media vs user media

| | Demo | User |
|---|---|---|
| Path | `/assets/demo/…` | `wxfile://usr/remora-media/…` |
| `storage` | `bundled` | `local` |
| Exists check | always true | `fs.accessSync` |
| Deletable | no | yes, only via app actions |
| Survives app update | yes, package asset | yes, until WeChat clears data |

The demo voice note is not packaged as audio; it is synthesised as a small WAV
into persistent local storage at seed time. This also demonstrates that local
audio playback works with a writable user-data path.

## 5. Thumbnails

- Photos/handwriting use the saved image directly (lazy-load in lists).
- Video uses the picker's thumbnail if available, copied locally; otherwise the
  UI falls back to a video badge/placeholder.
- No separate thumbnail generation is performed for photos in this MVP; this is
  documented as a future optimisation.

## 6. Deletion matrix

### Remove media while editing

- The file is removed from the working media array immediately.
- The local file is **not** deleted until the page is successfully saved.
- If the user leaves without saving, the original entry still references the
  file, so nothing is lost.
- On save, removed local files are unlinked (bundled files are ignored).

### Soft delete / recycle bin

- `deletedAt` is set; the page disappears from diary/search/insights.
- Media files remain untouched.
- Associated entry-mood records are removed from mood history.
- Retention: **30 days**.

### Restore

- `deletedAt` is cleared and `updatedAt` bumped.
- The app verifies local files with `fs.accessSync`; missing references are
  counted and the user is told “Restored — N media files missing”.
- The entry-mood record is recreated.

### Permanent delete

- The entry JSON is removed.
- Every `storage: 'local'` item is unlinked, including its `thumbPath`.
- Bundled demo media is never unlinked.
- Requires a destructive confirmation modal.

### Expired recycle purge

- Runs on app launch (`runMaintenance`).
- Entries with `deletedAt` older than 30 days are removed.
- Their local files are unlinked.
- This also runs after a reset/relaunch naturally.

### Reset demo data

- Removes entries, moods, draft and companion chat.
- Clears every file in `remora-media/` (including the demo voice note).
- Reseeds entries, moods and a fresh demo voice note.
- Preserves language, AI language and notification preferences.
- Requires confirmation and is labelled destructive.

## 7. Missing files

- Detail marks a media item `missing` after `fs.accessSync` fails.
- Missing photos render a dashed “Media unavailable” tile.
- Missing audio/video rows are disabled with the same localized label.
- Draft restoration filters out missing media.
- Restore reports the number of missing files.
- The app never throws on a broken reference.

## 8. Storage usage display

Profile shows:

- total used = local media bytes + storage metadata bytes;
- a split bar of media vs metadata;
- the media file count is computed by walking entries;
- metadata size from `wx.getStorageInfoSync().currentSize * 1024`;
- a reminder that media is stored on this device only.

There is no invented quota percentage. WeChat's internal quota is not presented
as a fixed number; copy/save failures are handled with localized errors.

## 9. Quota and failure handling

- `fs.copyFile` failures (disk full, permissions, missing temp file) show the
  copy-failed toast.
- Storage write failures are caught in pages and shown as “Could not save to
  local storage. Check available space.”
- Selecting a video over 50 MB is rejected before copying with a localized
  message.
- Recorder failure dismisses the overlay and explains the permission/error.
- Partially successful multi-photo imports keep successful items and report the
  failure.

## 10. Device changes and data loss

The app clearly explains:

- Clearing WeChat storage/cache or deleting Mini Program files can remove diary
  content.
- Changing phones does not transfer data automatically.
- There is no automatic backup/sync in this version.
- Export currently copies the diary as plain text to the clipboard on the same
  device.

These limitations are visible in Privacy & local storage and in the profile
storage card.

## 11. Export

`LocalExportService.buildText()` builds a plain-text document of all active
pages (date, time, title, body, mood, location, tags, media types). Profile
copies it with `wx.setClipboardData`. It excludes deleted pages, does not upload
anything and does not alter the originals.

## 12. No-upload guarantees

Static checks fail if any of the following appear in `miniprogram/`:

- `wx.uploadFile`
- `wx.cloud` / `cloudPath`
- `wx.request`
- `https://` / `http://`
- API-key-looking strings

Media paths in entries always point to package assets or the local user-data
directory. AI, speech recognition and companion responses are generated locally.

## 13. Verification evidence

- Seeded WAV is verified as a `RIFF` file after a simulator restart.
- Mocked album import was copied to `remora-media`, validated as JPEG, rendered
  in detail, and removed after permanent deletion.
- Handwriting was drawn in the simulator, exported, copied locally, saved,
  rendered, permanently deleted, and its file was verified gone.
- Restart persistence verified pages, moods, settings, language and the local
  voice note.
- Full report: [TESTING.md](TESTING.md).

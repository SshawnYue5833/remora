# Remora — Privacy and Security

## 1. Summary

Remora is deliberately local-first.

- All diary text, photos, video, voice notes, handwriting, moods, settings and
  AI-style reflections stay on the user's device.
- No diary content or media is uploaded, synchronized, backed up or sent to a
  third party.
- AI and speech recognition are local simulations.
- The only way content leaves the app is when the user explicitly copies the
  text export to the clipboard.

This is stated inside the app in **Privacy & local storage** and in the Profile
storage card.

## 2. What is stored and where

| Data | Storage | Leaves device? |
|---|---|---|
| Entry JSON | WeChat local storage | No |
| Mood records | WeChat local storage | No |
| Settings, draft, chat | WeChat local storage | No |
| User photo/video/audio/handwriting | `${USER_DATA_PATH}/remora-media/` | No |
| Demo images/video | Mini Program package | No |
| Demo voice note | Generated into local user data | No |
| AI/companion output | Local storage with the entry/chat | No |
| Text export | Clipboard, at the user's request | Only via the user's own paste action |

No analytics SDK, advertising SDK, server URL or API key is present.

Utility icon PNGs (Icons8 Windows 11 Outline) and the four bottom-tab icons
(Iconsax Linear, MIT) are packaged locally. The app has no remote icon fetches;
the downloader/build scripts are build-time only. Attribution is shown in
Profile → About.

## 3. Prohibited operations

The codebase contains none of the following (enforced by static tests):

- `wx.uploadFile`
- `wx.cloud` or `cloudPath`
- `wx.request`
- `http://` / `https://` URLs in product source
- external AI endpoints or keys

Media is copied with `wx.getFileSystemManager().copyFile` to a writable local
directory. Playback uses local paths.

## 4. Permissions

| Permission | When requested | Fallback |
|---|---|---|
| Camera / album | Only after tapping Photo or Video | Localized help modal with Open Settings; rest of app works |
| Microphone | Only after tapping Voice | Overlay closes, localized error; diary still works |
| Photo save / file system | Not needed; media stays in app storage | — |
| Location | Not requested | Location field is plain text |

The app does not request location, contacts, Bluetooth, clipboard read or
background network permissions. Privacy copy explains the two media permissions.

## 5. AI/privacy design

- AI analysis is **manual**; saving a page never triggers it.
- The mock AI only reads the entry text locally.
- Photos, video and audio are never analyzed or uploaded.
- AI output is stored separately from the source text.
- Suggested mood is not applied automatically.
- The original text is only replaced after a confirmation dialog; even then the
  UI marks the old analysis as outdated.
- Companion responses are deterministic local templates, not external model
  output.
- Neither feature claims to be therapy or medical advice; disclaimers are shown.

## 6. Deletion and retention

- Removing media from an unsaved working copy does not delete the original file
  until the page is saved.
- Soft delete keeps local files for 30 days so restore works.
- Restore verifies files and reports missing media.
- Permanent delete removes local files, including thumbnails.
- Expired recycle-bin entries are purged at launch.
- Reset Demo Data clears all content/media/chat/draft after a destructive
  confirmation, preserving language/AI/reminder preferences.
- Logout removes only the local session; diary data remains.
- Leaving the app, clearing WeChat storage or deleting Mini Program files can
  erase everything; this is disclosed.

## 7. Device changes and backups

- There is no automatic cross-device transfer.
- The app does not phone home to restore data.
- Users can copy a plain-text export for their own safekeeping.
- If future sync/backup is added, it must be a separate, explicit opt-in with
  clear scope and consent. The current UI labels those rows as future work.

## 8. Screenshots and sharing

- Screenshots and screen recording are controlled by WeChat/the OS, not by
  Remora.
- The privacy page notes this and asks users to keep it in mind when sharing
  their screen.
- App-level screenshot blocking is not implemented (and is not reliable across
  platforms).

## 9. Threat model and limits

Protected against:

- accidental cloud uploads (there are no upload APIs);
- accidental silent AI calls (no network code; analysis is explicit);
- data loss on media removal (deferred deletion until save);
- destructive actions without warning (confirmation modals);
- broken media references (missing-file UI and storage cleaning).

Not protected against:

- a compromised device, WeChat client or OS;
- someone with physical/unlocked access to the device/WeChat storage;
- WeChat clearing Mini Program data;
- device loss without an external backup;
- malicious modifications by someone who repackages the Mini Program.

Remora is not a secure vault. Users with high-sensitivity content should rely on
device encryption and their own backup practice.

## 10. Permissions/copy in the app

The Privacy page explains:

- local-only storage and the consequences of clearing it;
- on-device AI demo behavior;
- camera/album/microphone use and safe denial;
- screenshot limits;
- absence of cloud sync/backup.

The Profile storage card shows current local usage and notes “Media is stored on
this device only.”

## 11. Verification evidence

- Static scan: no upload/cloud/network/external-AI patterns (test suite).
- E2E: local photo copy and permanent deletion verified; handwriting copied,
  saved, rendered and removed; seeded local WAV verified after restart.
- Restart: entries, moods, session, language, and local media references
  persisted.
- No runtime console errors in the final E2E/media/persistence runs.
- Full results: [TESTING.md](TESTING.md).

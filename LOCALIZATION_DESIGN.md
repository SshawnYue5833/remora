# Remora — Localization Design

## 1. Scope

Remora supports exactly two languages:

1. **简体中文** (`zh-CN`)
2. **English** (`en`)

Japanese is completely out of scope. There is no Japanese dictionary, option,
screen label, test case or placeholder. Static tests scan all product source for
hiragana/katakana and fail the suite if any appears.

## 2. Where the selector appears

### Profile → Language

`wx.showActionSheet` with exactly two items, in this order:

```ts
[ dict.languages.zhCN, dict.languages.en ]
// ['简体中文', 'English']
```

Both locale dictionaries define the same two native names, so the list is
identical in either UI language.

### Welcome (after logout)

Two compact chips, also in the same order:

```
简体中文 · English
```

This is a convenience entry point before the user reaches Profile; it obeys the
same two-language rule.

The **AI response language** setting is a separate preference with three options:
“Follow each page”, “简体中文”, “English”. It does not add a third UI language.

## 3. First launch detection

`src/i18n/language.ts`:

1. Prefer `wx.getAppBaseInfo().language`.
2. Fall back to `wx.getSystemInfoSync().language`.
3. Normalize:
   - lowercase value starting with `zh` → `zh-CN`
   - lowercase value starting with `en` → `en`
   - missing/unsupported/error → `zh-CN`

`initI18n()` then:

- reads `settings.language`;
- if absent, writes the detected language to settings;
- sets the in-memory current language for the session.

## 4. Persistence and manual precedence

- Manual selection is written to `remora.v1.settings.language`.
- On subsequent launches, the stored value is used and system detection is not
  consulted again.
- The app never overwrites a manual choice.
- Reset Demo Data keeps the chosen language.
- Logout keeps the language.
- Restart verification in the simulator confirmed Chinese persisted after a full
  DevTools project close/open.

## 5. Files and architecture

```
src/i18n/
  index.ts            initI18n, getLanguage, setLanguage, dict, t
  language.ts         WeChat/system detection
  translate.ts        lookup, interpolation, system/text language mapping
  locales/
    index.ts          DICTS map
    zh-CN.ts          complete Simplified Chinese dictionary
    en.ts             complete English dictionary (source of truth for types)
```

- Dictionaries are nested objects with a shared shape.
- Arrays (weekdays, months) are dictionary data so date helpers stay pure.
- `DICTS` is typed from the English dictionary; the Chinese dictionary must
  satisfy the same shape.
- Tests compare every key path and fail on divergence.

### TypeScript usage

```ts
import { t, dict } from '../../src/i18n/index'

t('common.counts.entries', { count: 3 })
dict().wellbeing.checkInTitle
```

### WXML usage

Pages pass the full dictionary to WXML:

```ts
this.setData({ tr: dict() })
```

```xml
<text>{{tr.home.emptyTitle}}</text>
```

No user-facing copy is hardcoded in WXML. Static tests extract every `tr.*` key
and every `t('…')`, `toastKey('…')`, `setNavigationTitle('…')` call and verify
the key exists.

## 6. Switching behavior

`setLanguage(lang)`:

1. updates the in-memory current language;
2. persists the setting;
3. emits `bus.emit('language', lang)`;
4. the current page re-renders via `refresh()` / `setData({ tr, lang })`;
5. navigation bar title updates through `wx.setNavigationBarTitle`;
6. other tab pages refresh their `tr` in `onShow`, so they are correct as soon
   as they become visible;
7. the bottom navigation labels update from the `tr` property.

Components receive localized labels as props:

- mood selector: `labels="{{tr.moods}}"`;
- bottom nav: `tr="{{tr}}"`;
- calendar: `lang="{{lang}}"` + `tr="{{tr}}"`;
- cards/view models: localized labels/dates are prepared in TypeScript.

Switching language does **not** reload the app and does not translate existing
diary content.

## 7. Date and number formatting

Pure helpers in `src/utils/date.ts` use `lang`:

| Example | zh-CN | en |
|---|---|---|
| Month label | `2026年12月` | `December 2026` |
| Full date | `12月13日 星期日` | `Sunday, December 13` |
| Weekday short | `日` | `Sun` |
| Weekday full | `星期日` | `Sunday` |
| Time display | `14:05` | `2:05 PM` |
| Duration | `1:05` / `1:01:01` | same |
| Bytes | `1.5 KB` / `3 MB` | same |
| Relative | 今天 / 昨天 | Today / Yesterday |

Weeks are Monday-first in both locales. The expanded month grid uses a 42-cell
stable layout. Count strings use templates such as `{count} 条记录` / `{count}
entries`, with one-item variants for English.

**Native picker caveat:** the WeChat time picker itself follows the
system/WeChat 24-hour UI. Remora stores `HH:mm` and displays a locale-aware label
(e.g., `1:59 PM`) next to the picker.

## 8. Content language vs UI language

- Diary entries store exactly what the user typed; they are never translated.
- Search does not translate.
- AI analysis stores its own response language.
- In the simulated Chinese UI, English demo diary content remains English,
  which is the required behavior.

## 9. AI response language

Priority used by the mock AI:

1. explicit `settings.aiLanguage` if it is `zh-CN` or `en`;
2. otherwise (`auto`) detect the entry's language from title/body;
3. fall back to the current UI language.

Language detection is a small CJK-vs-Latin heuristic in
`detectTextLanguage()`; it is only for mock AI/companion responses, never for
changing the UI.

Generated demo analyses are created in the language used for seeding.

## 10. Testing

### Automated

`tests/core.ts` verifies:

- key-path parity between dictionaries;
- non-empty strings;
- no kana in either dictionary;
- language names and order;
- system-language mapping for `zh_CN`, `zh-Hans`, `en-US`, unsupported values;
- translation interpolation;
- localized date/month/weekday/time/byte/duration output;
- Chinese and English AI/companion responses;
- demo content preserved.

`scripts/run-tests.mjs` adds:

- no Japanese kana anywhere in product source;
- every `tr.*` and static `t()`/`toastKey()` key exists;
- WXML uses no method calls/object-literal bindings;
- package stays under 2 MB.

### Simulator

- Initial launch detected English (system language) and seeded English content.
- Profile action sheet switched to Simplified Chinese and back immediately.
- Welcome chips switched both ways.
- Navigation labels, diary labels, month/weekday labels, summary cards and nav
  title changed.
- Existing English diary text did not change.
- Manual Chinese persisted across a full project restart; the UI returned in
  Chinese and the switch back to English persisted too.

See [TESTING.md](TESTING.md) for the complete results and limitations.

## 11. Known limitations

- Native pickers/action sheets use WeChat's own locale presentation; the
  surrounding app text and display labels are localized.
- A missing dictionary key renders the key string itself (and is prevented by
  static tests).
- Third-party content (user diary text, AI Chinese text) is never re-translated
  when UI language changes.

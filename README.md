# Remora

A local-first multimedia diary built as a native WeChat Mini Program.

Remora is a warm, paper-inspired personal notebook: write a dated page, attach
photos, video, a voice note or a handwritten sketch, note a mood, and return to
a gentle view of your own days. Everything — text, media, moods and settings —
stays on the device. There is no backend, cloud service or network request.

## Documentation

- [docs/FEATURES.md](docs/FEATURES.md) — functional overview, feature inventory, user flows, routes, validation and non-functional requirements.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — technical architecture, diagrams, data model, internal service contracts, testing and build details.

## Quick start

1. Open WeChat Developer Tools.
2. Import this project folder. `project.config.json` already points
   `miniprogramRoot` at `miniprogram/`, uses base library **3.18.2** and enables
   the TypeScript compiler plugin. Replace the test AppID if needed.
3. Press **Compile**. There is no separate npm build step for the Mini Program.
4. To run checks locally:

```bash
npm install
npm test                 # TypeScript test build + 70 logic assertions + static checks
npm run e2e              # full UI flow (requires DevTools automation on ws://127.0.0.1:9420)
npm run e2e:media        # local media copy/cleanup checks
npm run e2e:persistence  # language + data persistence checks
npm run visual           # screenshot checks
```

Automation scripts require the project window open in WeChat Developer Tools
with automation enabled:

```bash
./cli.bat open --project "<repo path>"
./cli.bat auto --project "<repo path>" --auto-port 9420 --trust-project
```

## Project layout

```text
miniprogram/   Packaged Mini Program (pages, components, assets, src)
tests/         Logic tests compiled by npm test
scripts/       Test runner, E2E scripts, asset generation
design/        Icon/font source and attribution assets
docs/          Production FEATURES.md and ARCHITECTURE.md
```

## Attribution

UI icons are from [Icons8](https://icons8.com/icons/all), recoloured and stored
locally; there are no runtime downloads. See
[design/icons8/ATTRIBUTION.md](design/icons8/ATTRIBUTION.md). The brand
wordmark is rendered at build time from **Caveat Brush** (SIL Open Font License
1.1); see [design/fonts/ATTRIBUTION.md](design/fonts/ATTRIBUTION.md). Confirm
the appropriate licenses before a commercial release.

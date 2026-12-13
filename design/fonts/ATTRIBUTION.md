# Caveat Brush

- Source: [Google Fonts — Caveat Brush](https://fonts.google.com/specimen/Caveat+Brush),
  package `@fontsource/caveat-brush` 5.3.1.
- License: SIL Open Font License 1.1 — see `OFL-CaveatBrush.txt`.
- Use: build-time only. `scripts/build-wordmark.cjs` embeds the woff2 to render
  `miniprogram/assets/brand-wordmark.png`; the app ships only the PNG and makes
  no font request at runtime.

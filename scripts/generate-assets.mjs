// Generates Remora's local design assets (PNG icons, demo media).
// Requires Chrome/Edge + ffmpeg on this machine. Assets are committed outputs.
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = resolve(import.meta.dirname, '..')
const TMP = join(ROOT, 'design', '.render')
const ICONS = join(ROOT, 'miniprogram', 'assets', 'icons')
const MOODS = join(ROOT, 'miniprogram', 'assets', 'moods')
const ILLUS = join(ROOT, 'miniprogram', 'assets', 'illustrations')
const DEMO = join(ROOT, 'miniprogram', 'assets', 'demo')
for (const d of [TMP, ICONS, MOODS, ILLUS, DEMO]) mkdirSync(d, { recursive: true })

const chromeCandidates = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]
const CHROME = chromeCandidates.find((p) => existsSync(p))
if (!CHROME) throw new Error('Chrome or Edge not found')

let renderCount = 0
function render(svg, outPath, w, h, transparent = false) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;padding:0;width:${w}px;height:${h}px;overflow:hidden;background:${transparent ? 'transparent' : '#FFFDF8'}}
  svg{display:block;width:${w}px;height:${h}px}
  </style></head><body>${svg}</body></html>`
  const htmlPath = join(TMP, `r${renderCount++}.html`)
  writeFileSync(htmlPath, html, 'utf8')
  const args = [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    '--force-device-scale-factor=1', `--window-size=${w},${h}`,
    '--disable-extensions', '--log-level=3',
    `--screenshot=${outPath}`, pathToFileURL(htmlPath).href,
  ]
  if (transparent) args.unshift('--default-background-color=00000000')
  const r = spawnSync(CHROME, args, { timeout: 30000, stdio: 'ignore' })
  if (!existsSync(outPath)) throw new Error(`render failed: ${outPath} (${r.status})`)
}

// ---------------------------------------------------------------- icon set
const INK = '#292B36'
const ACCENTS = {
  rose: '#C95677', green: '#5F924A', orange: '#BE7520', lavender: '#7D61A8',
}
const wrap = (inner, color = INK) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`

const iconPaths = {
  plus: `<path d="M24 11v26M11 24h26"/>`,
  camera: `<rect x="6" y="14" width="36" height="26" rx="7"/><circle cx="24" cy="27" r="8"/><path d="M17 14l3-5h8l3 5"/><circle cx="36.5" cy="20.5" r="1.4" fill="${INK}" stroke="none"/>`,
  video: `<rect x="5" y="13" width="27" height="22" rx="7"/><path d="M32 20l10-5v18l-10-5z"/><circle cx="13" cy="19" r="1.4" fill="${INK}" stroke="none"/>`,
  mic: `<rect x="17" y="5" width="14" height="24" rx="7"/><path d="M10 24a14 14 0 0 0 28 0M24 38v6M17 44h14"/>`,
  pen: `<path d="M32 6l10 10L17 41l-13 3 3-13z"/><path d="M28 10l10 10M8 31l9 9"/>`,
  search: `<circle cx="21" cy="21" r="12"/><path d="M30 30l11 11"/>`,
  filter: `<path d="M7 14h34M7 24h22M7 34h12"/><circle cx="34" cy="14" r="3.5" fill="#FFFDF8"/><circle cx="23" cy="24" r="3.5" fill="#FFFDF8"/><circle cx="15" cy="34" r="3.5" fill="#FFFDF8"/>`,
  trash: `<path d="M9 13h30M19 13V8h10v5M13 13l2 27h18l2-27M20 20v13M28 20v13"/>`,
  restore: `<path d="M9 24a15 15 0 1 0 4.5-10.7"/><path d="M8 5v10h10"/>`,
  heart: `<path d="M24 41S7 30 7 17.5A9.5 9.5 0 0 1 24 11a9.5 9.5 0 0 1 17 6.5C41 30 24 41 24 41z"/>`,
  'heart-filled': `<path d="M24 41S7 30 7 17.5A9.5 9.5 0 0 1 24 11a9.5 9.5 0 0 1 17 6.5C41 30 24 41 24 41z" fill="#F28BA8" stroke="#C95677"/>`,
  sparkles: `<path d="M22 5l3.6 9.4L35 18l-9.4 3.6L22 31l-3.6-9.4L9 18l9.4-3.6z"/><path d="M38 28l1.8 4.7L45 34.5l-5.2 1.8L38 41l-1.8-4.7L31 34.5l5.2-1.8z"/>`,
  calendar: `<rect x="6" y="10" width="36" height="32" rx="8"/><path d="M6 20h36M15 5v9M33 5v9"/><circle cx="16" cy="28" r="1.6" fill="${INK}" stroke="none"/><circle cx="24" cy="28" r="1.6" fill="${INK}" stroke="none"/><circle cx="32" cy="28" r="1.6" fill="${INK}" stroke="none"/><circle cx="16" cy="35" r="1.6" fill="${INK}" stroke="none"/><circle cx="24" cy="35" r="1.6" fill="${INK}" stroke="none"/>`,
  clock: `<circle cx="24" cy="24" r="18"/><path d="M24 13v12l8 5"/>`,
  location: `<path d="M24 44s14-12.5 14-24A14 14 0 0 0 10 20c0 11.5 14 24 14 24z"/><circle cx="24" cy="20" r="5"/>`,
  tag: `<path d="M26 5H8v18L27 42l15-15z"/><circle cx="17" cy="14" r="3"/>`,
  'chevron-right': `<path d="M18 10l14 14-14 14"/>`,
  'chevron-down': `<path d="M10 18l14 14 14-14"/>`,
  'chevron-left': `<path d="M30 10L16 24l14 14"/>`,
  close: `<path d="M11 11l26 26M37 11L11 37"/>`,
  check: `<path d="M8 25l11 11 21-23"/>`,
  play: `<path d="M16 10l22 14-22 14z" fill="${INK}" stroke="none"/>`,
  'play-white': `<path d="M16 10l22 14-22 14z" fill="#FFFFFF" stroke="none"/>`,
  pause: `<path d="M16 10v28M32 10v28"/>`,
  download: `<path d="M24 6v26M13 21l11 11 11-11M7 34v8h34v-8"/>`,
  lock: `<rect x="9" y="21" width="30" height="22" rx="6"/><path d="M15 21v-6a9 9 0 0 1 18 0v6"/><circle cx="24" cy="32" r="2.5"/>`,
  cloud: `<path d="M14 35h22a8 8 0 0 0 1-16 12 12 0 0 0-23-2 9 9 0 0 0 0 18z"/>`,
  crown: `<path d="M6 36h36L38 12l-9 8-5-13-5 13-9-8z"/>`,
  book: `<path d="M7 7h14a6 6 0 0 1 6 6v28a5 5 0 0 0-5-5H7zM41 7H27a6 6 0 0 0-6 6v28a5 5 0 0 1 5-5h15z"/>`,
  language: `<circle cx="24" cy="24" r="18"/><path d="M6 24h36M24 6c5 5 8 11 8 18s-3 13-8 18c-5-5-8-11-8-18s3-13 8-18z"/>`,
  bell: `<path d="M12 34h24l-3-5V20a9 9 0 0 0-18 0v9zM20 39a4 4 0 0 0 8 0"/>`,
  info: `<circle cx="24" cy="24" r="18"/><path d="M24 21v12"/><circle cx="24" cy="14.5" r="1.7" fill="${INK}" stroke="none"/>`,
  logout: `<path d="M20 7H8v34h12M27 16l8 8-8 8M35 24H17"/>`,
  refresh: `<path d="M39 14a17 17 0 1 0 2 19"/><path d="M41 6v11H30"/>`,
  storage: `<ellipse cx="24" cy="12" rx="16" ry="6"/><path d="M8 12v24c0 3.3 7.2 6 16 6s16-2.7 16-6V12"/><path d="M8 24c0 3.3 7.2 6 16 6s16-2.7 16-6"/>`,
  export: `<path d="M24 6v26M15 15l9-9 9 9"/><path d="M8 30v11h32V30"/>`,
  image: `<rect x="6" y="9" width="36" height="30" rx="7"/><circle cx="17" cy="19" r="3.5"/><path d="M9 34l10-10 8 8 6-5 7 7"/>`,
  'image-off': `<rect x="6" y="9" width="36" height="30" rx="7"/><path d="M9 34l10-10 8 8 6-5 7 7M8 8l32 32"/>`,
  waveform: `<path d="M7 24h4M15 17v14M22 11v26M29 16v16M36 21v6M42 19v10"/>`,
  sun: `<circle cx="24" cy="24" r="8"/><path d="M24 5v5M24 38v5M5 24h5M38 24h5M10 10l3.5 3.5M34.5 34.5L38 38M38 10l-3.5 3.5M13.5 34.5L10 38"/>`,
  moon: `<path d="M34 6a18 18 0 1 0 8 27 15 15 0 0 1-8-27z"/>`,
  leaf: `<path d="M8 40C8 20 21 8 41 7c0 20-12 33-33 33z"/><path d="M8 40L29 19"/>`,
  flower: `<circle cx="24" cy="24" r="6"/><path d="M24 6a8 8 0 0 1 0 12 8 8 0 0 1 0-12zM24 30a8 8 0 0 1 0 12 8 8 0 0 1 0-12zM6 24a8 8 0 0 1 12 0 8 8 0 0 1-12 0zM30 24a8 8 0 0 1 12 0 8 8 0 0 1-12 0z"/>`,
  grid: `<rect x="7" y="7" width="14" height="14" rx="4"/><rect x="27" y="7" width="14" height="14" rx="4"/><rect x="7" y="27" width="14" height="14" rx="4"/><rect x="27" y="27" width="14" height="14" rx="4"/>`,
  notebook: `<rect x="9" y="6" width="30" height="36" rx="6"/><path d="M17 6v36M23 17h9M23 24h9M23 31h6"/>`,
  fish: `<path d="M6 24c8-10 18-12 27-5 3-4 7-6 9-6-1 5-2 8-2 11s1 6 2 11c-2 0-6-2-9-6-9 7-19 5-27-5z"/><circle cx="17" cy="21" r="1.6" fill="${INK}" stroke="none"/>`,
  edit: `<path d="M28 8l12 12L19 41H7V29z"/><path d="M24 12l12 12"/>`,
  heartleaf: `<path d="M24 41S7 30 7 17.5A9.5 9.5 0 0 1 24 11a9.5 9.5 0 0 1 17 6.5C41 30 24 41 24 41z"/><path d="M24 18v14M17 25h14"/>`,
  persons: `<circle cx="18" cy="17" r="7"/><path d="M5 40c0-8 6-13 13-13s13 5 13 13"/><circle cx="34" cy="19" r="5"/><path d="M32 30c6 0 11 4 11 10"/>`,
  chart: `<path d="M6 41h36M12 35V24M22 35V14M32 35V27M42 35V9"/>`,
}

// Utility icons now come from Icons8 (npm run icons8); keep this generator
// from overwriting them when regenerating mood art/illustrations/demo media.
const GENERATE_UI_ICONS = false
if (GENERATE_UI_ICONS) {
  for (const [name, inner] of Object.entries(iconPaths)) {
    render(wrap(inner), join(ICONS, `${name}.png`), 96, 96, true)
  }
}

// tab icons: ink idle + accent active
const navIcons = {
  diary: { inner: `<rect x="9" y="6" width="30" height="36" rx="7"/><path d="M18 6v36M25 18h7M25 25h7"/><path d="M12 15h2M12 24h2M12 33h2"/>` },
  wellbeing: { inner: `<path d="M24 41S7 30 7 17.5A9.5 9.5 0 0 1 24 11a9.5 9.5 0 0 1 17 6.5C41 30 24 41 24 41z"/><path d="M24 39V22M24 29l-5-4M24 26l5-4"/>` },
  insights: { inner: `<path d="M7 41h34M12 37V26M22 37V16M32 37V28M41 37V10"/><path d="M8 13l7-4 7 4 8-6 9 4"/>` },
  profile: { inner: `<circle cx="24" cy="15" r="8"/><path d="M7 42c0-9.4 7.6-15 17-15s17 5.6 17 15"/>` },
}
if (GENERATE_UI_ICONS) {
  for (const [name, { inner }] of Object.entries(navIcons)) {
    for (const [suffix, color] of [['', INK], ['-active', ACCENTS[{ diary: 'rose', wellbeing: 'green', insights: 'orange', profile: 'lavender' }[name]]]]) {
      render(wrap(inner, color), join(ICONS, `nav-${name}${suffix}.png`), 96, 96, true)
    }
  }
}

// ---------------------------------------------------------------- moods
const MOODS_SRC = {
  happy: {
    fill: '#FEF8DC', ink: '#292B36',
    body: `<circle cx="32" cy="33" r="22" fill="#F5D65E" stroke="#B89A12" stroke-width="2.6"/>
      <path d="M23 30c1.6-2.4 5.4-2.4 7 0M36 30c1.6-2.4 5.4-2.4 7 0" stroke="#292B36" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M21 39c3 5.2 12 5.2 15 0" stroke="#292B36" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <circle cx="19" cy="36" r="3" fill="#F28BA8" opacity=".55"/>
      <circle cx="46" cy="36" r="3" fill="#F28BA8" opacity=".55"/>`,
  },
  excited: {
    body: `<circle cx="32" cy="33" r="22" fill="#FCE4C4" stroke="#BE7520" stroke-width="2.6"/>
      <path d="M23 27l6 4M41 27l-6 4" stroke="#292B36" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M20 36c3 8 12 9 16 1" stroke="#292B36" stroke-width="2.8" stroke-linecap="round" fill="#F28BA8"/>
      <path d="M11 12l1.8 5 5 1.8-5 1.8L11 26l-1.8-5.4-5-1.8 5-1.8z" fill="#F5D65E" stroke="#BE7520" stroke-width="2"/>
      <path d="M53 17l1.3 3.7 3.7 1.3-3.7 1.3L53 27l-1.3-3.7L48 22l3.7-1.3z" fill="#F28BA8" stroke="#C95677" stroke-width="2"/>`,
  },
  calm: {
    body: `<circle cx="32" cy="33" r="22" fill="#E3F6F3" stroke="#2F9187" stroke-width="2.6"/>
      <path d="M22 30c2-2 6-2 8 0M34 30c2-2 6-2 8 0" stroke="#292B36" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <path d="M24 38c4 3.4 12 3.4 16 0" stroke="#292B36" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <path d="M50 12c4 0 6 2 6 6-4 0-6-2-6-6z" fill="#91C978" stroke="#5F924A" stroke-width="1.8"/>`,
  },
  grateful: {
    body: `<path d="M32 54S10 41 10 24.5A11.5 11.5 0 0 1 32 16a11.5 11.5 0 0 1 22 8.5C54 41 32 54 32 54z" fill="#FDE7EC" stroke="#C95677" stroke-width="2.8"/>
      <path d="M22 27c3-4 7-4 10 0" stroke="#292B36" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <path d="M25 35c4 3.6 10 3.6 14 0" stroke="#292B36" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <path d="M14 12l1.4 4 4 1.4-4 1.4L14 23l-1.4-4.2-4-1.4 4-1.4z" fill="#F5D65E" stroke="#B89A12" stroke-width="1.6"/>`,
  },
  neutral: {
    body: `<circle cx="32" cy="33" r="22" fill="#E6F6FB" stroke="#3E93AC" stroke-width="2.6"/>
      <circle cx="24" cy="29" r="2" fill="#292B36"/><circle cx="40" cy="29" r="2" fill="#292B36"/>
      <path d="M25 41h14" stroke="#292B36" stroke-width="2.8" stroke-linecap="round"/>`,
  },
  tired: {
    body: `<circle cx="32" cy="33" r="22" fill="#F2EBFA" stroke="#7D61A8" stroke-width="2.6"/>
      <path d="M21 30c2 2.6 6 2.6 8 0M35 30c2 2.6 6 2.6 8 0" stroke="#292B36" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <ellipse cx="32" cy="41" rx="4" ry="3" fill="#292B36"/>
      <path d="M48 12h8l-8 7h8M52 4h6l-6 5h6" stroke="#7D61A8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  },
  anxious: {
    body: `<circle cx="32" cy="33" r="22" fill="#FDF0DF" stroke="#BE7520" stroke-width="2.6"/>
      <path d="M22 26c2-2 5-2 7 0M35 26c2-2 5-2 7 0" stroke="#292B36" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <path d="M24 42c2-3 4 3 6 0s4 3 6 0 4 3 6 0" stroke="#292B36" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <path d="M51 32c0 4-2 6-4 7 0-4 1-6 4-7z" fill="#78CBE2" stroke="#3E93AC" stroke-width="1.8"/>`,
  },
  sad: {
    body: `<circle cx="32" cy="33" r="22" fill="#E6F6FB" stroke="#3E93AC" stroke-width="2.6"/>
      <path d="M21 28c2-2.4 6-2.4 8 0M35 28c2-2.4 6-2.4 8 0" stroke="#292B36" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <path d="M25 43c4-4 10-4 14 0" stroke="#292B36" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <path d="M45 32c0 4-2 7-4 7s-3-2-3-4c0-2 4-6 7-9z" fill="#78CBE2" stroke="#3E93AC" stroke-width="1.8"/>`,
  },
  frustrated: {
    body: `<circle cx="32" cy="33" r="22" fill="#FDE7EC" stroke="#C95677" stroke-width="2.6"/>
      <path d="M21 25l8 4M43 25l-8 4" stroke="#292B36" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="25" cy="33" r="2" fill="#292B36"/><circle cx="39" cy="33" r="2" fill="#292B36"/>
      <path d="M24 43c2-3 4 3 6 0s4 3 6 0 4 3 6 0" stroke="#292B36" stroke-width="2.6" stroke-linecap="round" fill="none"/>`,
  },
}

for (const [name, m] of Object.entries(MOODS_SRC)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round">${m.body}</svg>`
  render(svg, join(MOODS, `${name}.png`), 128, 128, true)
}

// ---------------------------------------------------------------- illustrations
const emptyNotebook = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" fill="none" stroke="#292B36" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
  <path d="M120 90c40-16 82-10 120 10v190c-38-20-80-26-120-10z" fill="#FFFFFF"/>
  <path d="M360 90c-40-16-82-10-120 10v190c38-20 80-26 120-10z" fill="#FFFFFF"/>
  <path d="M240 100v190" stroke="#A98BD2" stroke-width="3" stroke-dasharray="2 9"/>
  <path d="M145 135h65M145 162h55M145 189h65M270 135h60M270 162h45" stroke="#E8E3DC" stroke-width="3"/>
  <path d="M158 228c14-8 26-8 40 0M158 250c10-6 20-6 30 0" stroke="#78CBE2" stroke-width="3"/>
  <circle cx="303" cy="238" r="15" fill="#FDF0DF" stroke="#F4A64A" stroke-width="3"/>
  <path d="M303 229v18M294 238h18" stroke="#F4A64A" stroke-width="3"/>
  <path d="M86 64l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" fill="#F5D65E" stroke="#B89A12" stroke-width="2.6"/>
  <path d="M398 150l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#F28BA8" stroke="#C95677" stroke-width="2.4"/>
  <path d="M74 260c18-16 40-16 58 0" stroke="#91C978" stroke-width="3"/>
  <path d="M84 260c0-12 10-20 18-22-2 12-8 18-18 22z" fill="#EDF7E8" stroke="#5F924A" stroke-width="2.6"/>
  <circle cx="384" cy="72" r="6" fill="#F28BA8" stroke="none"/>
  <circle cx="414" cy="96" r="4" fill="#65C8BE" stroke="none"/>
</svg>`
render(emptyNotebook, join(ILLUS, 'empty-notebook.png'), 480, 360, true)

const leafDoodle = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none" stroke="#5F924A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
<path d="M20 100C20 52 52 22 102 18c0 50-30 82-82 82z" fill="#EDF7E8"/><path d="M20 100L70 52"/><path d="M48 76l-3-18M60 62l-1-16M72 52l2-14" stroke="#91C978"/></svg>`
render(leafDoodle, join(ILLUS, 'leaf.png'), 144, 144, true)

const sparkleDoodle = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M55 12l7 22 22 7-22 7-7 22-7-22-22-7 22-7z" fill="#FEF8DC" stroke="#B89A12" stroke-width="3"/>
<path d="M96 62l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#FDE7EC" stroke="#C95677" stroke-width="2.6"/>
<circle cx="30" cy="98" r="4" fill="#78CBE2"/><circle cx="96" cy="24" r="3" fill="#91C978"/></svg>`
render(sparkleDoodle, join(ILLUS, 'sparkle.png'), 144, 144, true)

const heartDoodle = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M60 104S16 76 16 42a21 21 0 0 1 44-8 21 21 0 0 1 44 8c0 34-44 62-44 62z" fill="#FDE7EC" stroke="#C95677" stroke-width="3.4"/>
<path d="M38 42c3-8 9-11 16-11" stroke="#F28BA8" stroke-width="4"/></svg>`
render(heartDoodle, join(ILLUS, 'heart.png'), 144, 144, true)

// ---------------------------------------------------------------- demo photos
const demoScenes = {
  sunset: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDE7EC"/><stop offset=".55" stop-color="#FCD9B8"/><stop offset="1" stop-color="#F5D65E"/></linearGradient></defs>
  <rect width="600" height="450" fill="url(#sky)"/>
  <circle cx="430" cy="170" r="72" fill="#F4A64A"/><circle cx="430" cy="170" r="94" fill="none" stroke="#F4A64A" stroke-width="3" opacity=".45"/><circle cx="430" cy="170" r="114" fill="none" stroke="#F4A64A" stroke-width="2" opacity=".25"/>
  <path d="M0 330c90-52 170-48 250-8s160 34 350-22v150H0z" fill="#91C978" stroke="#3A3540" stroke-width="5"/>
  <path d="M0 376c120-30 210-16 300 12s190 8 300-20v82H0z" fill="#65C8BE" stroke="#3A3540" stroke-width="5"/>
  <path d="M180 306c6-30 10-48 22-66M202 252c-16-6-22-18-24-30 18 2 26 12 26 28M202 272c14-8 26-6 34 2-10 12-22 14-34 6" stroke="#3A3540" stroke-width="4" fill="#EDF7E8"/>
  <path d="M96 110c18-14 36-14 54 0M120 96c10-8 20-8 30 0" stroke="#3A3540" stroke-width="4" fill="none" stroke-linecap="round"/>
  <g transform="translate(56 350) rotate(-4)"><rect x="0" y="0" width="190" height="58" rx="6" fill="#FFFDF8" stroke="#3A3540" stroke-width="3"/><text x="18" y="38" font-family="Segoe Script, cursive" font-size="27" fill="#292B36">golden hour</text><path d="M150 44l8-8 8 8" stroke="#F28BA8" stroke-width="3" fill="none"/></g>
</svg>`,
  cafe: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450">
  <rect width="600" height="450" fill="#FDF0DF"/>
  <rect x="0" y="300" width="600" height="150" fill="#E9C9A3" stroke="#3A3540" stroke-width="5"/>
  <rect x="70" y="60" width="180" height="150" rx="10" fill="#E6F6FB" stroke="#3A3540" stroke-width="5"/>
  <path d="M70 130h180M160 60v150" stroke="#3A3540" stroke-width="4"/>
  <circle cx="228" cy="94" r="22" fill="#F5D65E" stroke="#3A3540" stroke-width="4"/>
  <ellipse cx="360" cy="330" rx="120" ry="24" fill="#F9E4CB" stroke="#3A3540" stroke-width="4"/>
  <path d="M300 190h112v86a44 44 0 0 1-44 44h-24a44 44 0 0 1-44-44z" fill="#FFFFFF" stroke="#3A3540" stroke-width="5"/>
  <path d="M412 215h20a30 30 0 0 1 0 60h-20" fill="none" stroke="#3A3540" stroke-width="5"/>
  <path d="M312 240h88M312 272h88" stroke="#78CBE2" stroke-width="6" opacity=".7"/>
  <path d="M334 175c-8-18 8-24 0-42M366 175c8-18-8-24 0-42M398 175c-8-18 8-24 0-42" stroke="#3A3540" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"/>
  <rect x="130" y="330" width="150" height="22" rx="8" fill="#F28BA8" stroke="#3A3540" stroke-width="4" transform="rotate(-8 205 341)"/>
  <rect x="150" y="356" width="170" height="22" rx="8" fill="#A98BD2" stroke="#3A3540" stroke-width="4" transform="rotate(-4 235 367)"/>
  <path d="M470 260c0-42 30-64 68-68-2 42-28 66-68 68zM470 260c-2 30 10 46 26 54 6-24-2-42-26-54z" fill="#EDF7E8" stroke="#3A3540" stroke-width="4"/>
  <rect x="440" y="314" width="60" height="52" rx="8" fill="#F4A64A" stroke="#3A3540" stroke-width="4"/>
  <g transform="translate(40 26) rotate(-3)"><rect width="168" height="50" rx="5" fill="#FFFDF8" stroke="#3A3540" stroke-width="3"/><text x="16" y="34" font-family="Segoe Script, cursive" font-size="26" fill="#292B36">slow morning</text></g>
</svg>`,
  garden: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450">
  <rect width="600" height="450" fill="#EDF7E8"/>
  <path d="M0 360h600v90H0z" fill="#C8B08D" stroke="#3A3540" stroke-width="5"/>
  <path d="M0 380c80-18 140-8 200 4M300 392c90-22 180-18 300-2" stroke="#3A3540" stroke-width="3" fill="none" opacity=".4"/>
  <path d="M150 350V170M150 240c-40-10-60-44-58-78 42 8 62 40 58 78zM150 280c36-16 66-10 86 14-30 22-64 18-86-14zM150 205c30-24 64-24 88-4-26 26-60 28-88 4z" fill="#91C978" stroke="#3A3540" stroke-width="4"/>
  <circle cx="150" cy="130" r="34" fill="#F28BA8" stroke="#3A3540" stroke-width="4"/><circle cx="150" cy="130" r="14" fill="#F5D65E" stroke="#3A3540" stroke-width="4"/>
  <path d="M360 350V200" stroke="#3A3540" stroke-width="4"/>
  <path d="M360 230c-44-6-66-40-66-78 44 6 68 38 66 78z" fill="#65C8BE" stroke="#3A3540" stroke-width="4"/>
  <circle cx="360" cy="170" r="26" fill="#A98BD2" stroke="#3A3540" stroke-width="4"/><circle cx="360" cy="170" r="10" fill="#F5D65E" stroke="#3A3540" stroke-width="3"/>
  <path d="M470 350V250" stroke="#3A3540" stroke-width="4"/>
  <path d="M470 280c30-18 54-14 70 6-26 16-52 14-70-6z" fill="#91C978" stroke="#3A3540" stroke-width="4"/>
  <ellipse cx="520" cy="360" rx="54" ry="18" fill="#78CBE2" stroke="#3A3540" stroke-width="4"/>
  <path d="M520 342v-16M494 352c-10-18-24-24-40-24 4 20 18 30 40 24z" stroke="#3A3540" stroke-width="4" fill="#E6F6FB"/>
  <path d="M70 90c18-12 34-12 52 0M84 74c8-6 18-6 26 0" stroke="#3A3540" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M250 60l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" fill="#F5D65E" stroke="#B89A12" stroke-width="2.6"/>
  <g transform="translate(370 40) rotate(3)"><rect width="184" height="50" rx="5" fill="#FFFDF8" stroke="#3A3540" stroke-width="3"/><text x="14" y="34" font-family="Segoe Script, cursive" font-size="25" fill="#292B36">little green things</text></g>
</svg>`,
  sea: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450">
  <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6F6FB"/><stop offset=".7" stop-color="#78CBE2"/></linearGradient></defs>
  <rect width="600" height="450" fill="url(#s)"/>
  <circle cx="120" cy="110" r="54" fill="#F5D65E" stroke="#B89A12" stroke-width="4"/>
  <path d="M0 300c60-26 120-26 180 0s120 26 180 0 150-26 240 0v150H0z" fill="#65C8BE" stroke="#3A3540" stroke-width="5"/>
  <path d="M0 352c70-20 130-20 200 0s140 20 210 0 130-20 190 0" stroke="#FFFDF8" stroke-width="7" fill="none" opacity=".8"/>
  <path d="M330 288l90-14-18 42H350z" fill="#FFFDF8" stroke="#3A3540" stroke-width="4"/>
  <path d="M378 274v-96M378 182l52 72h-52" fill="#FDE7EC" stroke="#3A3540" stroke-width="4"/>
  <path d="M270 322h220" stroke="#3A3540" stroke-width="4"/>
  <path d="M470 130c16-10 32-10 48 0M500 116c8-6 16-6 24 0" stroke="#3A3540" stroke-width="4" fill="none" stroke-linecap="round"/>
  <g transform="translate(420 360) rotate(-3)"><rect width="140" height="50" rx="5" fill="#FFFDF8" stroke="#3A3540" stroke-width="3"/><text x="16" y="34" font-family="Segoe Script, cursive" font-size="27" fill="#292B36">sea air</text></g>
</svg>`,
  city: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450">
  <defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4E4A7A"/><stop offset="1" stop-color="#A98BD2"/></linearGradient></defs>
  <rect width="600" height="450" fill="url(#n)"/>
  <circle cx="470" cy="100" r="48" fill="#FEF8DC" stroke="#3A3540" stroke-width="4"/>
  <path d="M470 40v-14M470 174v-14M526 100h14M400 100h14" stroke="#F5D65E" stroke-width="4" stroke-linecap="round"/>
  <circle cx="90" cy="80" r="4" fill="#FFFDF8"/><circle cx="170" cy="50" r="3" fill="#FFFDF8"/><circle cx="260" cy="100" r="4" fill="#F5D65E"/><circle cx="340" cy="60" r="3" fill="#FFFDF8"/><circle cx="540" cy="190" r="3" fill="#FFFDF8"/>
  <path d="M0 450V250h90v-60h80v70h70v-110h100v120h80v-50h100v230z" fill="#5B5487" stroke="#292B36" stroke-width="5"/>
  <g fill="#F5D65E"><rect x="26" y="290" width="20" height="26" rx="2"/><rect x="62" y="290" width="20" height="26" rx="2"/><rect x="26" y="340" width="20" height="26" rx="2"/><rect x="110" y="232" width="20" height="26" rx="2"/><rect x="148" y="232" width="20" height="26" rx="2"/><rect x="110" y="282" width="20" height="26" rx="2"/><rect x="252" y="200" width="22" height="28" rx="2"/><rect x="292" y="200" width="22" height="28" rx="2"/><rect x="332" y="200" width="22" height="28" rx="2"/><rect x="252" y="254" width="22" height="28" rx="2"/><rect x="332" y="254" width="22" height="28" rx="2"/><rect x="446" y="290" width="22" height="28" rx="2"/><rect x="486" y="290" width="22" height="28" rx="2"/><rect x="526" y="290" width="22" height="28" rx="2"/><rect x="446" y="344" width="22" height="28" rx="2"/><rect x="526" y="344" width="22" height="28" rx="2"/></g>
  <path d="M178 190v-40M174 158h8" stroke="#292B36" stroke-width="4"/>
  <circle cx="178" cy="150" r="5" fill="#F28BA8"/>
  <g transform="translate(370 30) rotate(4)"><rect width="176" height="50" rx="5" fill="#FFFDF8" stroke="#3A3540" stroke-width="3"/><text x="16" y="34" font-family="Segoe Script, cursive" font-size="25" fill="#292B36">city lights</text></g>
</svg>`,
  desk: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450">
  <rect width="600" height="450" fill="#FDF6EA"/>
  <path d="M0 350h600v100H0z" fill="#E9D5B8" stroke="#3A3540" stroke-width="5"/>
  <g transform="rotate(-4 260 250)"><rect x="140" y="120" width="270" height="220" rx="10" fill="#FFFDF8" stroke="#3A3540" stroke-width="5"/>
  <path d="M180 170h190M180 205h190M180 240h190M180 275h150" stroke="#C9DDE8" stroke-width="4"/>
  <circle cx="430" cy="140" r="0" fill="none"/>
  <path d="M138 140h8M138 180h8M138 220h8M138 260h8M138 300h8" stroke="#3A3540" stroke-width="4"/></g>
  <path d="M430 120l8 46" stroke="#F28BA8" stroke-width="16" stroke-linecap="round"/>
  <path d="M430 120l-2-18" stroke="#3A3540" stroke-width="6" stroke-linecap="round"/>
  <path d="M462 110l-6 60" stroke="#65C8BE" stroke-width="14" stroke-linecap="round"/>
  <path d="M492 118l-10 60" stroke="#F5D65E" stroke-width="14" stroke-linecap="round"/>
  <rect x="80" y="250" width="130" height="90" rx="8" fill="#FEF8DC" stroke="#3A3540" stroke-width="4" transform="rotate(4 145 295)"/>
  <path d="M98 280h94M98 304h76" stroke="#B89A12" stroke-width="4"/>
  <circle cx="430" cy="300" r="50" fill="#FFFFFF" stroke="#3A3540" stroke-width="5"/>
  <circle cx="430" cy="300" r="34" fill="#E9C9A3" stroke="#3A3540" stroke-width="4"/>
  <path d="M470 300h16a24 24 0 0 1 0 48h-16" stroke="#3A3540" stroke-width="5" fill="none"/>
  <path d="M508 220l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill="#F5D65E" stroke="#B89A12" stroke-width="2.6"/>
  <g transform="translate(40 30) rotate(-3)"><rect width="168" height="50" rx="5" fill="#FDE7EC" stroke="#3A3540" stroke-width="3"/><text x="16" y="34" font-family="Segoe Script, cursive" font-size="26" fill="#292B36">notes to self</text></g>
</svg>`,
  picnic: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450">
  <defs><linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6F6FB"/><stop offset="1" stop-color="#EDF7E8"/></linearGradient></defs>
  <rect width="600" height="450" fill="url(#p)"/>
  <circle cx="510" cy="90" r="46" fill="#F5D65E" stroke="#B89A12" stroke-width="4"/>
  <path d="M0 300c100-40 190-30 280 0s200 24 320-16v166H0z" fill="#91C978" stroke="#3A3540" stroke-width="5"/>
  <g transform="translate(120 250) rotate(-5)"><path d="M0 40h280v130H0z" fill="#FFFDF8" stroke="#3A3540" stroke-width="5"/>
  <path d="M0 40h280M70 40v130M140 40v130M210 40v130M0 83h280M0 126h280" stroke="#F28BA8" stroke-width="7" opacity=".8"/>
  <path d="M60 40h70v130H60zM130 40h70v130h-70zM200 40h70v130h-70z" fill="#E6F6FB" opacity=".5"/></g>
  <path d="M330 300h120l-14-58h-92z" fill="#E9C9A3" stroke="#3A3540" stroke-width="5"/>
  <path d="M350 300c0-50 22-76 40-76s40 26 40 76" fill="none" stroke="#3A3540" stroke-width="5"/>
  <path d="M340 284h100" stroke="#3A3540" stroke-width="4"/>
  <circle cx="210" cy="320" r="22" fill="#F28BA8" stroke="#3A3540" stroke-width="4"/>
  <path d="M210 300c0-10 6-14 12-16" stroke="#3A3540" stroke-width="3" fill="none"/>
  <circle cx="280" cy="336" r="18" fill="#F5D65E" stroke="#3A3540" stroke-width="4"/>
  <path d="M80 360c10-18 30-22 48-14M400 180c14-10 28-10 42 0M380 150c8-6 16-6 24 0" stroke="#3A3540" stroke-width="4" fill="none" stroke-linecap="round"/>
  <g transform="translate(400 358) rotate(2)"><rect width="150" height="50" rx="5" fill="#FFFDF8" stroke="#3A3540" stroke-width="3"/><text x="16" y="34" font-family="Segoe Script, cursive" font-size="26" fill="#292B36">sun &amp; friends</text></g>
</svg>`,
  handwriting: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450">
  <rect width="600" height="450" fill="#FFFDF8"/>
  <g stroke="#CFDCE4" stroke-width="2"><path d="M40 120h520M40 170h520M40 220h520M40 270h520M40 320h520M40 370h520"/></g>
  <path d="M40 120v0" stroke="#F28BA8" stroke-width="0"/>
  <text x="65" y="155" font-family="Segoe Script, cursive" font-size="44" fill="#292B36">little things</text>
  <text x="65" y="205" font-family="Segoe Script, cursive" font-size="44" fill="#292B36">make a good day</text>
  <path d="M70 250c30-18 52 12 80-4s50-10 70 6" stroke="#3E93AC" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M70 292c40-16 74 16 112-2" stroke="#C95677" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M430 330S400 314 400 292a16 16 0 0 1 30-6 16 16 0 0 1 30 6c0 22-30 38-30 38z" fill="#FDE7EC" stroke="#C95677" stroke-width="4"/>
  <path d="M500 110l6 15 15 6-15 6-6 15-6-15-15-6 15-6z" fill="#FEF8DC" stroke="#B89A12" stroke-width="3"/>
  <path d="M64 330l6 15 15 6-15 6-6 15-6-15-15-6 15-6z" fill="#FEF8DC" stroke="#B89A12" stroke-width="3"/>
  <path d="M370 250c20-20 46-18 62 4" stroke="#91C978" stroke-width="4" fill="none"/>
</svg>`,
}

const ffmpeg = 'C:/Users/Shawn/AppData/Local/Microsoft/WinGet/Packages/yt-dlp.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-N-125875-g5d4d3bdc61-win64-gpl/bin/ffmpeg.exe'
if (!existsSync(ffmpeg)) throw new Error('ffmpeg not found')

for (const [name, svg] of Object.entries(demoScenes)) {
  const png = join(TMP, `${name}.png`)
  render(svg, png, 600, 450, false)
  const jpg = join(DEMO, `${name}.jpg`)
  const r = spawnSync(ffmpeg, ['-y', '-i', png, '-q:v', '5', jpg], { timeout: 30000, stdio: 'ignore' })
  if (!existsSync(jpg)) throw new Error(`jpeg failed ${name} ${r.status}`)
}

// demo video: gentle zoom over the picnic illustration with a soft chime
{
  const src = join(DEMO, 'picnic.jpg')
  const out = join(DEMO, 'picnic-video.mp4')
  const vf = `scale=1200:-1,zoompan=z='min(zoom+0.0009,1.10)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=100:s=600x450:fps=25,format=yuv420p`
  const af = `sine=frequency=523:duration=4,volume=0.05,afade=t=in:st=0:d=0.7,afade=t=out:st=3.3:d=0.7`
  const r = spawnSync(ffmpeg, [
    '-y', '-loop', '1', '-i', src, '-f', 'lavfi', '-i', af,
    '-t', '4', '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '31',
    '-c:a', 'aac', '-b:a', '32k', '-shortest', '-movflags', '+faststart', out,
  ], { timeout: 120000, stdio: 'ignore' })
  if (!existsSync(out)) throw new Error(`video failed ${r.status}`)
}

rmSync(TMP, { recursive: true, force: true })
console.log('assets generated:', renderCount, 'renders')

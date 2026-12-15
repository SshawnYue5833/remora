// Downloads the Remora UI icon set from Icons8 (Windows 11 Outline style).
// The app never loads these remotely; they are written into the package.
// Icons8 free-license attribution is shown in Profile → About and documented.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { PNG } from 'pngjs'

const ROOT = resolve(import.meta.dirname, '..')
const ICONS = join(ROOT, 'miniprogram', 'assets', 'icons')
const BACKUP = join(ROOT, 'design', 'icons-original')
const SOURCE_DIR = join(ROOT, 'design', 'icons8')
mkdirSync(SOURCE_DIR, { recursive: true })

const REGULAR = 'fluency-systems-regular'
const FILLED = 'fluency-systems-filled'
const INK = '#0B2C50'

// [local filename, Icons8 slug, style, tint]
const ICONS_MAP = [
  ['bell', 'bell'],
  ['book', 'book'],
  ['calendar', 'calendar'],
  ['camera', 'camera'],
  ['chart', 'statistics'],
  ['check', 'checkmark'],
  ['chevron-down', 'chevron-down'],
  ['chevron-left', 'chevron-left'],
  ['chevron-right', 'chevron-right'],
  ['clock', 'clock'],
  ['close', 'multiply'],
  ['cloud', 'cloud'],
  ['crown', 'crown'],
  ['download', 'download'],
  ['edit', 'pen'],
  ['export', 'export'],
  ['filter', 'filter'],
  ['fish', 'clown-fish'],
  ['flower', 'flower'],
  ['heart', 'like'],
  ['heart-filled', 'like', FILLED, '#F88838'],
  ['heartleaf', 'favorites'],
  ['image', 'image'],
  ['image-off', 'no-image'],
  ['info', 'info'],
  ['language', 'globe'],
  ['leaf', 'leaf'],
  ['location', 'place-marker'],
  ['lock', 'lock'],
  ['logout', 'logout-rounded'],
  ['mic', 'microphone'],
  ['moon', 'moon'],
  ['notebook', 'journal'],
  ['pause', 'pause', FILLED],
  ['pen', 'pen'],
  ['play', 'play', FILLED],
  ['play-white', 'play', FILLED, '#FFFFFF'],
  ['plus', 'plus-math'],
  ['refresh', 'refresh'],
  ['restore', 'undo'],
  ['recycle', 'recycle-sign'],
  ['search', 'search'],
  ['sparkles', 'sparkling'],
  ['storage', 'storage'],
  ['sun', 'sun'],
  ['tag', 'price-tag'],
  ['trash', 'trash'],
  ['video', 'video'],
  ['waveform', 'audio-wave'],
  ['pulse', 'pulse', REGULAR, '#FFD020'],
  // Bottom navigation: outline grey when idle, filled navy when active.
  ['nav-home', 'home', REGULAR, '#7D8CA3'],
  ['nav-home-active', 'home', FILLED, INK],
  ['nav-explore', 'compass', REGULAR, '#7D8CA3'],
  ['nav-explore-active', 'compass', FILLED, INK],
  ['nav-journey', 'clipboard', REGULAR, '#7D8CA3'],
  ['nav-journey-active', 'clipboard', FILLED, INK],
  ['nav-profile', 'user-male-circle', REGULAR, '#7D8CA3'],
  ['nav-profile-active', 'user-male-circle', FILLED, INK],
  ['persons', 'contacts'],
  ['grid', 'grid'],
]

function hexToRgb(hex) {
  const value = hex.replace('#', '')
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ]
}

function colorize(png, hex, forceAll = false) {
  const [r, g, b] = hexToRgb(hex)
  const data = png.data
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue
    if (!forceAll && data[i] > 245 && data[i + 1] > 245 && data[i + 2] > 245) continue
    data[i] = r
    data[i + 1] = g
    data[i + 2] = b
  }
  return png
}

async function download(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${response.status} ${url}`)
  const buffer = Buffer.from(await response.arrayBuffer())
  if (buffer[0] !== 0x89 || buffer[1] !== 0x50) throw new Error(`not a PNG: ${url}`)
  return buffer
}

async function main() {
  if (existsSync(ICONS) && !existsSync(BACKUP)) {
    cpSync(ICONS, BACKUP, { recursive: true })
    console.log('backed up original icons to', BACKUP)
  }

  const rows = []
  for (const [file, slug, style = REGULAR, tint = INK] of ICONS_MAP) {
    const url = `https://img.icons8.com/${style}/96/${slug}.png`
    const source = await download(url)
    const png = PNG.sync.read(source)
    colorize(png, tint, tint === '#FFFFFF')
    writeFileSync(join(ICONS, `${file}.png`), PNG.sync.write(png))
    rows.push({ file, slug, style, tint, url })
    console.log(`${file.padEnd(22)} ← ${style}/${slug}`)
  }

  const attribution = `# Icons8 Attribution

Remora's icons are from **Icons8**, using the **Windows 11 Outline** style
(\`${REGULAR}\`), the matching filled style (\`${FILLED}\`) for active states and
play/pause/favourite, and the bottom-navigation set (home, compass, clipboard,
user-male-circle).

- Source: https://icons8.com/icons/all
- Style: https://icons8.com/icons/set/windows-11--style-${REGULAR}
- License: https://icons8.com/license
- Icons were downloaded on 2026-12-13/14 and recoloured locally to Remora ink,
  muted grey for idle navigation or orange for the favourite heart. The app
  does not load Icons8 remotely.
- Free-license attribution is shown in Profile → About as
  "Icons by Icons8 · icons8.com". Confirm the appropriate Icons8 license before
  a commercial release.

| Remora file | Icons8 icon | Style | Tint |
|---|---|---|---|
${rows.map((row) => `| \`${row.file}.png\` | [${row.slug}](${row.url}) | ${row.style} | ${row.tint} |`).join('\n')}
`
  writeFileSync(join(SOURCE_DIR, 'ATTRIBUTION.md'), attribution)
  console.log(`\n${rows.length} icons written. Attribution: design/icons8/ATTRIBUTION.md`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

// Renders the four Iconsax Linear navigation icons in idle/active colours.
// Source SVGs are from the official Iconsax package (MIT).
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, cpSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const ROOT = resolve(import.meta.dirname, '..')
const SRC = join(ROOT, 'design', 'iconsax-source')
const ICONS = join(ROOT, 'miniprogram', 'assets', 'icons')
const BACKUP = join(ROOT, 'design', 'icons-original', 'icons8-nav')
const TMP = join(ROOT, 'design', '.iconsax-render')
const ATTR = join(ROOT, 'design', 'iconsax')
for (const d of [TMP, ATTR]) mkdirSync(d, { recursive: true })
if (!existsSync(BACKUP)) {
  mkdirSync(BACKUP, { recursive: true })
  for (const name of ['diary', 'wellbeing', 'insights', 'profile']) {
    cpSync(join(ICONS, `nav-${name}.png`), join(BACKUP, `nav-${name}.png`))
    cpSync(join(ICONS, `nav-${name}-active.png`), join(BACKUP, `nav-${name}-active.png`))
  }
}

const ITEMS = [
  { file: 'nav-diary', source: 'diary.svg', icon: 'book-saved', accent: '#0B2C50' },
  { file: 'nav-wellbeing', source: 'wellbeing.svg', icon: 'heart', accent: '#9C4A12' },
  { file: 'nav-insights', source: 'insights.svg', icon: 'chart', accent: '#1B5E9E' },
  { file: 'nav-profile', source: 'profile.svg', icon: 'profile', accent: '#9C4A12' },
]

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
if (!existsSync(chrome)) throw new Error('Chrome not found')

let count = 0
function render(svg, out, color) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;padding:0;width:96px;height:96px;background:transparent;overflow:hidden}
  svg{display:block;width:96px!important;height:96px!important}
  </style></head><body>${svg}</body></html>`
  const htmlPath = join(TMP, `icon-${count++}.html`)
  writeFileSync(htmlPath, html, 'utf8')
  const r = spawnSync(chrome, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    '--force-device-scale-factor=1', '--window-size=96,96',
    '--default-background-color=00000000',
    `--screenshot=${out}`, pathToFileURL(htmlPath).href,
  ], { timeout: 30000, stdio: 'ignore' })
  if (!existsSync(out)) throw new Error(`render failed ${out} (${r.status})`)
}

const rows = []
for (const item of ITEMS) {
  const source = readFileSync(join(SRC, item.source), 'utf8')
  const idle = source
  const active = source.split('#292B36').join(item.accent)
  render(idle.split('#292B36').join('#0B2C50'), join(ICONS, `${item.file}.png`), '#0B2C50')
  render(active, join(ICONS, `${item.file}-active.png`), item.accent)
  rows.push(item)
  console.log(`${item.file} ← Iconsax ${item.icon}`)
}
rmSync(TMP, { recursive: true, force: true })

const attribution = `# Iconsax Attribution

Remora's bottom-navigation icons use **Iconsax Linear** by Vuesax.

- Source: https://iconsax.io/ (app: https://app.iconsax.io/)
- Package used: \`iconsax\` v0.1.1, MIT, https://www.npmjs.com/package/iconsax
- Icons: ${rows.map((r) => `\`${r.icon}\` → \`${r.file}.png\``).join(', ')}
- License: MIT. The SVGs were recoloured locally to Remora ink and the four tab
  accent colours. No remote icon requests at runtime.

The SVGs are kept in \`design/iconsax-source/\`; the Icons8 nav icons that
preceded this change are backed up in \`design/icons-original/icons8-nav/\`.
`
writeFileSync(join(ATTR, 'ATTRIBUTION.md'), attribution)
console.log('Iconsax navigation icons written.')

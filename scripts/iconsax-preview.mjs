import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const ROOT = resolve(import.meta.dirname, '..')
const DATA = join(ROOT, 'design', 'iconsax-pkg', 'package', 'dist', 'data')
const OUT = join(ROOT, 'design', 'iconsax-candidates')
mkdirSync(OUT, { recursive: true })

const candidates = [
  ['school-learning', 'book'],
  ['school-learning', 'book-open'],
  ['archive', 'book-saved'],
  ['content-edit', 'note-favorite'],
  ['school-learning', 'note-2'],
  ['content-edit', 'note-text'],
  ['support-like-question', 'heart'],
  ['support-like-question', 'heart-tick'],
  ['business', 'health'],
  ['business', 'chart'],
  ['business', 'chart-2'],
  ['business', 'chart-square'],
  ['business', 'status-up'],
  ['business', 'presention-chart'],
  ['users', 'profile'],
  ['users', 'profile-circle'],
  ['users', 'user'],
]

const icons = []
for (const [category, name] of candidates) {
  const file = join(DATA, `${category}.json`)
  if (!existsSync(file)) continue
  const data = JSON.parse(readFileSync(file, 'utf8'))
  const svg = data[name] && data[name].linear
  if (!svg) continue
  const clean = svg
    .replace(/stroke="white"/g, 'stroke="#292B36"')
    .replace(/clip0_[0-9_]+/g, `clip0_${name.replace(/[^a-z0-9]/gi, '_')}`)
  writeFileSync(join(OUT, `${name}.svg`), clean)
  icons.push({ name, category, svg: clean })
}

const cells = icons.map(({ name, category, svg }) => `
  <div class="cell">
    <div class="box">${svg}</div>
    <div class="label">${name}<br><span>${category}</span></div>
  </div>`).join('')
const cols = 6
const rows = Math.ceil(icons.length / cols)
const width = cols * 170
const height = rows * 170 + 30
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;width:${width}px;height:${height}px;background:#FFFDF8;font-family:Arial,sans-serif}
.grid{display:flex;flex-wrap:wrap;padding:16px}
.cell{width:170px;height:170px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.box{width:96px;height:96px;display:flex;align-items:center;justify-content:center;background:#fff;border:1px solid #E8E3DC;border-radius:16px}
.box svg{width:64px!important;height:64px!important}
.label{margin-top:8px;font-size:12px;color:#333;text-align:center;line-height:1.35}
.label span{font-size:10px;color:#888}
</style></head><body><div class="grid">${cells}</div></body></html>`
const htmlPath = join(ROOT, 'design', 'iconsax-candidates.html')
writeFileSync(htmlPath, html)
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
if (!existsSync(chrome)) throw new Error('Chrome not found')
const out = join(ROOT, 'design', 'iconsax-candidates.png')
const r = spawnSync(chrome, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--force-device-scale-factor=1', `--window-size=${width},${height}`,
  '--default-background-color=FFFFFFFF', `--screenshot=${out}`,
  pathToFileURL(htmlPath).href,
], { timeout: 30000, stdio: 'ignore' })
if (!existsSync(out)) throw new Error(`screenshot failed ${r.status}`)
console.log('candidates:', icons.length, 'screenshot:', out)

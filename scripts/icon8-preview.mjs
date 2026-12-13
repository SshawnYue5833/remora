import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const ROOT = resolve(import.meta.dirname, '..')
const DIR = join(ROOT, 'design', 'icons8-candidates')
const files = readdirSync(DIR).filter((name) => name.endsWith('.png')).sort()
const valid = files.filter((name) => {
  const data = readFileSync(join(DIR, name))
  return data.length > 200 && data[0] === 0x89 && data[1] === 0x50
})

const cells = valid.map((name) => {
  const label = name.replace('.png', '')
  return `<div class="cell"><div class="box"><img src="./icons8-candidates/${name}" /></div><div class="label">${label}</div></div>`
}).join('')
const cols = 8
const rows = Math.ceil(valid.length / cols)
const width = cols * 150
const height = rows * 150 + 60
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;width:${width}px;height:${height}px;background:#FFFDF8;font-family:Arial,sans-serif}
.grid{display:flex;flex-wrap:wrap;padding:20px}
.cell{width:150px;height:150px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.box{width:86px;height:86px;display:flex;align-items:center;justify-content:center;background:#fff;border:1px solid #E8E3DC;border-radius:16px}
.box img{width:64px;height:64px;object-fit:contain}
.label{margin-top:8px;font-size:11px;color:#555;text-align:center;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
</style></head><body><div class="grid">${cells}</div></body></html>`
const htmlPath = join(ROOT, 'design', 'icons8-candidates.html')
writeFileSync(htmlPath, html)
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
if (!existsSync(chrome)) throw new Error('Chrome not found')
const out = join(ROOT, 'design', 'icons8-candidates.png')
const r = spawnSync(chrome, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--force-device-scale-factor=1', `--window-size=${width},${height}`,
  '--default-background-color=FFFFFFFF',
  `--screenshot=${out}`, pathToFileURL(htmlPath).href,
], { timeout: 30000, stdio: 'ignore' })
if (!existsSync(out)) throw new Error(`screenshot failed ${r.status}`)
console.log('candidates:', valid.length, 'screenshot:', out)

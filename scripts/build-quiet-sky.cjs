// Renders the quiet-space illustration: pale halo, rising sun, level symmetric
// cloud and little z z, matching the supplied reference.
const fs = require('fs')
const path = require('path')
const { spawnSync } = require('child_process')

const ROOT = path.resolve(__dirname, '..')
const TMP = path.join(ROOT, 'design', '.render')
const OUT = path.join(ROOT, 'miniprogram', 'assets', 'illustrations', 'quiet-sky.png')
const chromeCandidates = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]
const CHROME = chromeCandidates.find((p) => fs.existsSync(p))
if (!CHROME) throw new Error('Chrome or Edge not found')
fs.mkdirSync(TMP, { recursive: true })

// Cloud = union of a straight rounded base + two equal side lobes + centre lobe.
// Thick silhouette first, then the same shapes as fill, leaves one even outline
// around a level, symmetric cloud.
const cloudShapes = `
  <rect x="76" y="138" width="168" height="50" rx="25"/>
  <circle cx="106" cy="148" r="32"/>
  <circle cx="214" cy="148" r="32"/>
  <circle cx="160" cy="134" r="42"/>`

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240">
  <circle cx="160" cy="120" r="78" fill="#FFF4D2"/>
  <g stroke="#F5B82E" stroke-width="7" stroke-linecap="round">
    <path d="M160 46V24"/>
    <path d="M112 64L96 46"/>
    <path d="M78 112H58"/>
    <path d="M242 112H262"/>
  </g>
  <circle cx="160" cy="120" r="56" fill="#FFE7A0" stroke="#F5B82E" stroke-width="7"/>
  <g fill="#C7D4E2" stroke="#C7D4E2" stroke-width="14" stroke-linejoin="round">${cloudShapes}</g>
  <g fill="#F8FAFD">${cloudShapes}</g>
  <g fill="none" stroke="#9AA7B8" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M210 52h14l-14 14h14"/>
    <path d="M228 32h9l-9 9h9"/>
  </g>
</svg>`

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;width:320px;height:240px;background:transparent;overflow:hidden}
svg{display:block;width:320px;height:240px}
</style></head><body>${svg}</body></html>`

const htmlPath = path.join(TMP, 'quiet-sky.html')
fs.writeFileSync(htmlPath, html, 'utf8')
const args = [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--force-device-scale-factor=1', '--window-size=320,240', '--disable-extensions',
  '--log-level=3', '--default-background-color=00000000',
  `--screenshot=${OUT}`, `file:///${htmlPath.replace(/\\/g, '/')}`,
]
const r = spawnSync(CHROME, args, { timeout: 30000, stdio: 'ignore' })
if (!fs.existsSync(OUT)) throw new Error(`render failed (${r.status})`)
console.log(`wrote ${OUT}`)

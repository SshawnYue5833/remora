// Renders the check-in card illustration (sun, hills, pines) to a local PNG.
const fs = require('fs')
const path = require('path')
const { spawnSync } = require('child_process')

const ROOT = path.resolve(__dirname, '..')
const TMP = path.join(ROOT, 'design', '.render')
const OUT = path.join(ROOT, 'miniprogram', 'assets', 'illustrations', 'checkin-scene.png')
const chromeCandidates = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]
const CHROME = chromeCandidates.find((p) => fs.existsSync(p))
if (!CHROME) throw new Error('Chrome or Edge not found')
fs.mkdirSync(TMP, { recursive: true })

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300" viewBox="0 0 480 300">
  <g fill="#FFFFFF" opacity="0.9">
    <path d="M40 78c0-10 8-18 18-18 4-12 15-20 28-20 12 0 22 7 27 17 3-2 7-3 11-3 11 0 20 9 20 20 0 2 0 3-1 5H41c-1-1-1-1-1-1z"/>
    <path d="M260 56c0-8 7-14 15-14 3-9 11-14 20-14 9 0 17 5 20 13 2-1 5-2 8-2 8 0 15 7 15 15 0 1 0 2-1 3h-77z"/>
  </g>
  <g stroke="#F88838" stroke-width="8" stroke-linecap="round">
    <path d="M360 24v-14M360 198v14M276 110h-14M444 110h14M301 51l-10-10M429 39l-10 10M301 169l-10 10M429 179l-10-10"/>
  </g>
  <circle cx="360" cy="110" r="56" fill="#F88838"/>
  <circle cx="338" cy="100" r="5" fill="#0B2C50"/>
  <circle cx="382" cy="100" r="5" fill="#0B2C50"/>
  <path d="M342 126c10 12 26 12 36 0" fill="none" stroke="#0B2C50" stroke-width="5" stroke-linecap="round"/>
  <circle cx="326" cy="118" r="7" fill="#FFD020" opacity="0.85"/>
  <circle cx="394" cy="118" r="7" fill="#FFD020" opacity="0.85"/>
  <g fill="none" stroke="#0B2C50" stroke-width="4" stroke-linecap="round">
    <path d="M90 150c8-8 16-8 24 0M104 150c8-8 16-8 24 0"/>
    <path d="M180 120c6-6 12-6 18 0M190 120c6-6 12-6 18 0"/>
  </g>
  <path d="M0 300V236c52-54 132-82 216-52 38 14 72 36 112 38 56 2 106-22 152-52v130z" fill="#C8E8FF"/>
  <path d="M0 300v-44c66-46 146-58 230-30 58 20 116 34 176 22 30-6 54-16 74-28v80z" fill="#4A9FF5"/>
  <g fill="#0B2C50">
    <path d="M70 258l-26 42h52zM70 232l-20 34h40z"/>
    <rect x="66" y="292" width="8" height="8"/>
    <path d="M120 268l-20 32h40zM120 246l-15 26h30z"/>
    <rect x="116" y="294" width="8" height="6"/>
    <path d="M430 262l-24 38h48zM430 238l-18 30h36z"/>
    <rect x="426" y="294" width="8" height="6"/>
  </g>
</svg>`

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;width:480px;height:300px;background:transparent;overflow:hidden}
svg{display:block;width:480px;height:300px}
</style></head><body>${svg}</body></html>`

const htmlPath = path.join(TMP, 'checkin-scene.html')
fs.writeFileSync(htmlPath, html, 'utf8')
const args = [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--force-device-scale-factor=1', '--window-size=480,300', '--disable-extensions',
  '--log-level=3', '--default-background-color=00000000',
  `--screenshot=${OUT}`, `file:///${htmlPath.replace(/\\/g, '/')}`,
]
const r = spawnSync(CHROME, args, { timeout: 30000, stdio: 'ignore' })
if (!fs.existsSync(OUT)) throw new Error(`render failed (${r.status})`)
console.log(`wrote ${OUT}`)

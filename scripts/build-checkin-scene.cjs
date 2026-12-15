// Renders the full-width check-in card scene (clouds, birds, hills, pines).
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

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="694" height="190" viewBox="0 0 694 190">
  <g fill="#FFFFFF" opacity="0.92">
    <path d="M150 70c0-9 7-16 16-16 4-10 13-17 24-17 11 0 20 6 24 15 3-1 6-2 9-2 10 0 18 8 18 18 0 1 0 2-1 3H151c-1-1-1-1-1-1z"/>
    <path d="M252 98c0-7 6-12 13-12 3-8 9-12 17-12 8 0 15 4 17 11 2-1 4-1 6-1 7 0 13 6 13 13 0 1 0 2-1 3h-65z"/>
  </g>
  <g fill="none" stroke="#0B2C50" stroke-width="3.4" stroke-linecap="round">
    <path d="M205 112c6-6 12-6 18 0M214 112c6-6 12-6 18 0"/>
    <path d="M330 128c5-5 10-5 15 0M338 128c5-5 10-5 15 0"/>
  </g>
  <path d="M0 148C95 92 200 86 300 116c90 26 160 30 248 12 64-14 112-20 146-8v70H0z" fill="#C8E8FF"/>
  <path d="M0 172c110-34 232-40 342-16 90 20 182 22 262 4 38-8 68-12 90-8v38H0z" fill="#4A9FF5"/>
  <g fill="#0B2C50">
    <path d="M118 150l-22 36h44zM118 128l-17 28h34z"/>
    <rect x="114" y="184" width="8" height="6"/>
    <path d="M168 164l-17 27h34zM168 146l-13 22h26z"/>
    <rect x="164" y="186" width="8" height="4"/>
    <path d="M640 158l-22 36h44zM640 136l-17 28h34z"/>
    <rect x="636" y="186" width="8" height="4"/>
    <path d="M580 170l-15 24h30zM580 154l-12 20h24z"/>
  </g>
</svg>`

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;width:694px;height:190px;background:transparent;overflow:hidden}
svg{display:block;width:694px;height:190px}
</style></head><body>${svg}</body></html>`

const htmlPath = path.join(TMP, 'checkin-scene.html')
fs.writeFileSync(htmlPath, html, 'utf8')
const args = [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--force-device-scale-factor=1', '--window-size=694,190', '--disable-extensions',
  '--log-level=3', '--default-background-color=00000000',
  `--screenshot=${OUT}`, `file:///${htmlPath.replace(/\\/g, '/')}`,
]
const r = spawnSync(CHROME, args, { timeout: 30000, stdio: 'ignore' })
if (!fs.existsSync(OUT)) throw new Error(`render failed (${r.status})`)
console.log(`wrote ${OUT}`)

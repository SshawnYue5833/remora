// Renders the brush-style Remora wordmark with a yellow swipe.
// Requires Chrome/Edge; outputs a committed PNG. Font: Caveat Brush (OFL).
const fs = require('fs')
const path = require('path')
const { spawnSync } = require('child_process')

const ROOT = path.resolve(__dirname, '..')
const TMP = path.join(ROOT, 'design', '.render')
const OUT = path.join(ROOT, 'miniprogram', 'assets', 'brand-wordmark.png')
const FONT = path.join(ROOT, 'design', 'fonts', 'caveat-brush-latin-400-normal.woff2')
const chromeCandidates = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]
const CHROME = chromeCandidates.find((p) => fs.existsSync(p))
if (!CHROME) throw new Error('Chrome or Edge not found')
fs.mkdirSync(TMP, { recursive: true })

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="270" viewBox="0 140 960 270">
  <g transform="rotate(-1.6 480 260)">
    <path d="M36 210 C170 170 380 162 560 174 C700 182 820 172 924 190 L908 278 C800 302 640 298 500 302 C340 308 160 314 48 288 Z" fill="#FFD020"/>
    <path d="M74 224 C220 196 408 188 590 198 C718 206 826 198 898 214 L884 292 C742 310 566 306 404 310 C254 314 124 308 62 290 Z" fill="#FFD020" opacity="0.92"/>
    <path d="M120 236 C280 212 470 208 640 216 L636 246 C470 240 290 246 130 262 Z" fill="#FFE066" opacity="0.55"/>
  </g>
  <text x="480" y="362" text-anchor="middle" font-family="CaveatBrush" font-size="260"
    fill="#0B2C50" stroke="#FFFFFF" stroke-width="16" paint-order="stroke"
    transform="rotate(-2.6 480 310)">Remora</text>
</svg>`

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:CaveatBrush;src:url("${FONT.replace(/\\/g, '/')}") format("woff2");}
html,body{margin:0;padding:0;width:960px;height:270px;background:transparent;overflow:hidden}
svg{display:block;width:960px;height:270px}
</style></head><body>${svg}</body></html>`

const htmlPath = path.join(TMP, 'wordmark.html')
fs.writeFileSync(htmlPath, html, 'utf8')
const args = [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--force-device-scale-factor=1', '--window-size=960,270', '--disable-extensions',
  '--log-level=3', '--default-background-color=00000000',
  `--screenshot=${OUT}`, `file:///${htmlPath.replace(/\\/g, '/')}`,
]
const r = spawnSync(CHROME, args, { timeout: 30000, stdio: 'ignore' })
if (!fs.existsSync(OUT)) throw new Error(`render failed (${r.status})`)
console.log(`wrote ${OUT}`)

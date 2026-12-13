const fs = require('fs')
const automator = require('miniprogram-automator')

const OUT = 'D:/Projects_Wechat/remora/design/final'
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
let failures = 0
function check(ok, label, extra) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${ok ? '' : ` :: ${extra || ''}`}`)
  if (!ok) failures += 1
}

;(async () => {
  const mp = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9420' })
  await wait(1200)
  await mp.reLaunch('/pages/diary/index')
  await wait(800)
  const pages = [
    ['wellbeing', 'pages/wellbeing/index'],
    ['insights', 'pages/insights/index'],
    ['profile', 'pages/profile/index'],
    ['diary', 'pages/diary/index'],
  ]
  for (const [key, path] of pages) {
    const page = await mp.currentPage()
    const nav = await page.$('#bottomNav')
    check(!!nav, `bottom nav exists on ${page.path}`)
    const called = await mp.evaluate((k) => {
      const p = getCurrentPages().slice(-1)[0]
      const nav = p.selectComponent('#bottomNav')
      if (!nav) return false
      nav.onTap({ currentTarget: { dataset: { key: k } } })
      return true
    }, key)
    check(called, `bottom nav handler is reachable for ${key}`)
    let current = await mp.currentPage()
    for (let i = 0; i < 25 && current.path !== path; i += 1) {
      await wait(200)
      current = await mp.currentPage()
    }
    await wait(300)
    const stack = await mp.pageStack()
    check(current.path === path, `bottom nav opens ${key}`, current.path)
    check(stack.length === 1, `tab ${key} is a root page (no back arrow)`, `stack=${stack.length}`)
    await mp.screenshot({ path: `${OUT}/tab-${key}.png` })
  }
  mp.disconnect()
  console.log(`\nNav: ${failures} failed`)
  if (failures) process.exitCode = 1
})().catch((e) => { console.error(e); process.exit(1) })

const fs = require('fs')
const path = require('path')
const automator = require('miniprogram-automator')

const OUT = 'D:/Projects_Wechat/remora/design/screens'
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function main() {
  const mp = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9420' })
  const errors = []
  mp.on('console', (msg) => {
    const type = msg && msg.type
    const text = JSON.stringify(msg && msg.args)
    if (type === 'error') errors.push(text)
    console.log('CONSOLE', type, text.slice(0, 300))
  })
  mp.on('exception', (err) => {
    errors.push(JSON.stringify(err))
    console.log('EXCEPTION', JSON.stringify(err).slice(0, 500))
  })

  await mp.reLaunch('/pages/diary/index')
  await wait(800)

  const entries = await mp.evaluate(() => wx.getStorageSync('remora.v1.entries') || [])
  const first = entries.find((e) => !e.deletedAt)
  const deleted = entries.find((e) => e.deletedAt)
  console.log('entries:', entries.length, 'first:', first && first.id)

  const pages = [
    { route: '/pages/diary/index', name: 'diary', kind: 'reLaunch' },
    { route: '/pages/wellbeing/index', name: 'wellbeing', kind: 'redirect' },
    { route: '/pages/insights/index', name: 'insights', kind: 'redirect' },
    { route: '/pages/profile/index', name: 'profile', kind: 'redirect' },
    { route: '/pages/search/index', name: 'search', kind: 'navigate' },
    { route: '/pages/recycle/index', name: 'recycle', kind: 'navigate' },
    { route: '/pages/companion/index', name: 'companion', kind: 'navigate' },
    { route: '/pages/privacy/index', name: 'privacy', kind: 'navigate' },
    { route: '/pages/welcome/index', name: 'welcome', kind: 'navigate' },
    { route: '/pages/handwriting/index', name: 'handwriting', kind: 'navigate' },
    { route: `/pages/detail/index?id=${first.id}`, name: 'detail', kind: 'navigate' },
    { route: '/pages/editor/index', name: 'editor-new', kind: 'navigate' },
    { route: `/pages/editor/index?id=${first.id}`, name: 'editor-edit', kind: 'navigate' },
  ]

  for (const item of pages) {
    try {
      if (item.kind === 'reLaunch') await mp.reLaunch(item.route)
      else if (item.kind === 'redirect') await mp.redirectTo(item.route)
      else {
        // keep a fresh stack from a tab
        await mp.redirectTo('/pages/diary/index')
        await wait(250)
        await mp.navigateTo(item.route)
      }
      await wait(900)
      const page = await mp.currentPage()
      const data = await page.data()
      const keys = Object.keys(data || {})
      const hasWordmark = !!(await page.$('.wordmark'))
      await mp.screenshot({ path: `${OUT}/${item.name}.png` })
      console.log(`PAGE ${item.name} route=${page.path} keys=${keys.length} wordmark=${hasWordmark}`)
    } catch (e) {
      errors.push(`tour ${item.name}: ${e.message}`)
      console.log(`PAGE ${item.name} FAILED:`, e.message)
    }
    await wait(200)
  }

  console.log('ERRORS:', errors.length)
  errors.slice(0, 10).forEach((e) => console.log('ERR', e.slice(0, 400)))
  mp.disconnect()
  if (errors.length) process.exitCode = 1
}

main().catch((e) => { console.error(e); process.exit(1) })

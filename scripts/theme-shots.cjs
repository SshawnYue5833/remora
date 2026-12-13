const fs = require('fs')
const automator = require('miniprogram-automator')

const OUT = 'D:/Projects_Wechat/remora/design/theme-v2'
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  const mp = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9420' })
  const errors = []
  mp.on('console', (m) => { if (m && m.type === 'error') errors.push(JSON.stringify(m.args)) })
  mp.on('exception', (e) => errors.push(JSON.stringify(e)))
  async function snap(name) {
    await mp.screenshot({ path: `${OUT}/${name}.png` })
    console.log('shot', name)
  }
  const tabs = [
    ['/pages/diary/index', 'home'],
    ['/pages/wellbeing/index', 'wellbeing'],
    ['/pages/insights/index', 'insights'],
    ['/pages/profile/index', 'profile'],
  ]
  for (const [route, name] of tabs) {
    await mp.reLaunch(route)
    await wait(900)
    await snap(name)
    if (name === 'profile') {
      await mp.pageScrollTo(1000)
      await wait(400)
      await snap('profile-bottom')
      await mp.pageScrollTo(0)
      await wait(200)
    }
  }

  await mp.reLaunch('/pages/diary/index')
  await wait(600)
  await mp.evaluate(() => {
    getCurrentPages().slice(-1)[0].selectComponent('#calendar').toggle()
  })
  await wait(500)
  await snap('calendar-expanded')
  await mp.evaluate(() => {
    getCurrentPages().slice(-1)[0].selectComponent('#calendar').toggle()
  })
  await wait(400)

  await mp.navigateTo('/pages/editor/index')
  await wait(900)
  await snap('editor-top')
  await mp.pageScrollTo(600)
  await wait(400)
  await snap('editor-tools')
  await mp.navigateBack()
  await wait(500)

  await mp.reLaunch('/pages/diary/index')
  await wait(600)
  await mp.navigateTo('/pages/detail/index?id=seed-01')
  await wait(900)
  await snap('detail')
  await mp.navigateBack()
  await wait(500)

  for (const [route, name] of [
    ['/pages/search/index', 'search'],
    ['/pages/recycle/index', 'recycle'],
    ['/pages/welcome/index', 'welcome'],
    ['/pages/privacy/index', 'privacy'],
  ]) {
    await mp.navigateTo(route)
    await wait(800)
    await snap(name)
    await mp.navigateBack()
    await wait(400)
  }

  await mp.reLaunch('/pages/diary/index')
  await wait(500)
  const state = await mp.evaluate(() => ({
    lang: (wx.getStorageSync('remora.v1.settings') || {}).language,
    entries: (wx.getStorageSync('remora.v1.entries') || []).length,
    userPages: (wx.getStorageSync('remora.v1.entries') || []).filter((e) => !e.id.startsWith('seed-')).map((e) => e.title),
    chat: wx.getStorageSync('remora.v1.chat') || null,
    draft: wx.getStorageSync('remora.v1.draft') || null,
  }))
  console.log(JSON.stringify({ ...state, page: (await mp.currentPage()).path, errors }))
  mp.disconnect()
})().catch((e) => { console.error(e); process.exit(1) })

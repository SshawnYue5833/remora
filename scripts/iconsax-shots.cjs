const automator = require('miniprogram-automator')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  const mp = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9420' })
  const errors = []
  mp.on('console', (m) => { if (m && m.type === 'error') errors.push(JSON.stringify(m.args)) })
  mp.on('exception', (e) => errors.push(JSON.stringify(e)))
  const shots = [
    ['/pages/diary/index', 'home'],
    ['/pages/wellbeing/index', 'wellbeing'],
    ['/pages/insights/index', 'insights'],
    ['/pages/profile/index', 'profile-top'],
  ]
  for (const [route, name] of shots) {
    await mp.reLaunch(route)
    await wait(900)
    await mp.screenshot({ path: `D:/Projects_Wechat/remora/design/icons8-final-ui/${name}.png` })
    if (name === 'profile-top') {
      await mp.pageScrollTo(1000)
      await wait(500)
      await mp.screenshot({ path: 'D:/Projects_Wechat/remora/design/icons8-final-ui/profile-about.png' })
    }
    console.log('shot', name)
  }
  await mp.reLaunch('/pages/diary/index')
  await wait(700)
  await mp.evaluate(() => {
    const panel = getCurrentPages().slice(-1)[0].selectComponent('#calendar')
    panel.toggle()
  })
  await wait(600)
  await mp.screenshot({ path: 'D:/Projects_Wechat/remora/design/icons8-final-ui/calendar-expanded.png' })
  await mp.evaluate(() => {
    const panel = getCurrentPages().slice(-1)[0].selectComponent('#calendar')
    panel.toggle()
  })
  await wait(500)
  await mp.reLaunch('/pages/diary/index')
  await wait(500)
  const state = await mp.evaluate(() => ({
    lang: (wx.getStorageSync('remora.v1.settings') || {}).language,
    entries: (wx.getStorageSync('remora.v1.entries') || []).length,
    userPages: (wx.getStorageSync('remora.v1.entries') || []).filter((e) => !e.id.startsWith('seed-')).map((e) => e.title),
    chat: wx.getStorageSync('remora.v1.chat') || null,
    draft: wx.getStorageSync('remora.v1.draft') || null,
  }))
  const page = await mp.currentPage()
  console.log(JSON.stringify({ ...state, page: page.path, errors }))
  mp.disconnect()
})().catch((e) => { console.error(e); process.exit(1) })

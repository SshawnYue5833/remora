const automator = require('miniprogram-automator')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  const mp = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9420' })
  await mp.reLaunch('/pages/diary/index')
  await wait(700)
  const home = await mp.currentPage()
  const fab = await home.$('.fab')
  if (!fab) throw new Error('FAB not found')
  await fab.tap()
  await wait(800)
  await mp.pageScrollTo(0)
  await wait(300)
  await mp.screenshot({ path: 'D:/Projects_Wechat/remora/design/icons8-final-ui/editor-top.png' })
  await mp.pageScrollTo(620)
  await wait(400)
  await mp.screenshot({ path: 'D:/Projects_Wechat/remora/design/icons8-final-ui/editor-tools.png' })
  await mp.navigateBack()
  await wait(500)
  await mp.reLaunch('/pages/diary/index')
  await wait(450)
  const state = await mp.evaluate(() => ({
    lang: (wx.getStorageSync('remora.v1.settings') || {}).language,
    entries: (wx.getStorageSync('remora.v1.entries') || []).length,
    userPages: (wx.getStorageSync('remora.v1.entries') || []).filter((e) => !e.id.startsWith('seed-')).map((e) => e.title),
    chat: wx.getStorageSync('remora.v1.chat') || null,
    draft: wx.getStorageSync('remora.v1.draft') || null,
  }))
  const page = await mp.currentPage()
  console.log(JSON.stringify({ ...state, page: page.path }))
  mp.disconnect()
})().catch((e) => { console.error(e); process.exit(1) })

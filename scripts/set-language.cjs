const automator = require('miniprogram-automator')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const lang = process.argv[2] === 'zh-CN' ? 'zh-CN' : 'en'

;(async () => {
  const mp = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9420' })
  await mp.reLaunch('/pages/profile/index')
  await wait(800)
  const index = lang === 'zh-CN' ? 0 : 1
  await mp.mockWxMethod('showActionSheet', { tapIndex: index, errMsg: 'showActionSheet:ok' })
  const page = await mp.currentPage()
  const rows = await page.$$('.menu-row')
  await rows[0].tap()
  await wait(900)
  await mp.restoreWxMethod('showActionSheet')
  const current = await mp.evaluate(() => wx.getStorageSync('remora.v1.settings').language)
  console.log('language set to', current)
  mp.disconnect()
  if (current !== lang) process.exit(1)
})().catch((e) => { console.error(e); process.exit(1) })

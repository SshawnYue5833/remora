const automator = require('miniprogram-automator')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const mode = process.argv[2]

;(async () => {
  const mp = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9420' })
  await wait(900)
  if (mode === 'mark') {
    const result = await mp.evaluate(() => {
      const marker = Date.now()
      const settings = wx.getStorageSync('remora.v1.settings') || {}
      wx.setStorageSync('remora.v1.settings', { ...settings, language: 'zh-CN' })
      wx.setStorageSync('remora.test.marker', marker)
      const user = wx.getStorageSync('remora.v1.user') || {}
      const entries = wx.getStorageSync('remora.v1.entries') || []
      return {
        marker,
        language: wx.getStorageSync('remora.v1.settings').language,
        userCreatedAt: user.createdAt,
        firstEntry: entries[0] && { id: entries[0].id, createdAt: entries[0].createdAt },
      }
    })
    console.log('MARK', JSON.stringify(result))
  } else if (mode === 'clear') {
    await mp.evaluate(() => wx.removeStorageSync('remora.test.marker'))
    console.log('CLEARED')
  } else {
    const result = await mp.evaluate(() => {
      const settings = wx.getStorageSync('remora.v1.settings') || {}
      const user = wx.getStorageSync('remora.v1.user') || {}
      const entries = wx.getStorageSync('remora.v1.entries') || []
      return {
        marker: wx.getStorageSync('remora.test.marker') || null,
        language: settings.language || null,
        userCreatedAt: user.createdAt,
        firstEntry: entries[0] && { id: entries[0].id, createdAt: entries[0].createdAt },
      }
    })
    const page = await mp.currentPage()
    const data = await page.data()
    console.log('CHECK', JSON.stringify({ ...result, pageLang: data.lang }))
  }
  mp.disconnect()
})().catch((e) => { console.error(e); process.exit(1) })

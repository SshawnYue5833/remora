const automator = require('miniprogram-automator')
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

;(async () => {
  const mp = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9420' })
  mp.on('console', (msg) => console.log('CONSOLE', JSON.stringify(msg)))
  mp.on('exception', (err) => console.log('EXCEPTION', JSON.stringify(err)))

  try {
    const state = await mp.evaluate(() => {
      try {
        return {
          pages: getCurrentPages().map((p) => p.route),
          settings: wx.getStorageSync('remora.v1.settings'),
          entries: (wx.getStorageSync('remora.v1.entries') || []).length,
          appData: getApp().globalData,
          appLaunch: !!getApp(),
        }
      } catch (e) {
        return { error: String(e && e.stack || e) }
      }
    })
    console.log('state:', JSON.stringify(state).slice(0, 2000))
  } catch (e) {
    console.log('evaluate failed:', e.message)
  }

  try {
    await mp.reLaunch('/pages/diary/index')
    console.log('relaunch ok')
  } catch (e) {
    console.log('relaunch failed:', e.message)
  }
  await wait(3000)

  try {
    const page = await mp.currentPage()
    console.log('page:', page && page.path)
    console.log('data:', JSON.stringify(await page.data()).slice(0, 800))
    console.log('wordmark:', !!(await page.$('.wordmark')))
    console.log('screen:', !!(await page.$('.screen')))
  } catch (e) {
    console.log('page inspect failed:', e.message)
  }

  await mp.screenshot({ path: 'D:/Projects_Wechat/remora/design/shot-diary.png' })
  console.log('screenshot saved')
  mp.disconnect()
})().catch((err) => {
  console.error('FATAL', err)
  process.exit(1)
})

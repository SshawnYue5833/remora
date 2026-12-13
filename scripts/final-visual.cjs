const fs = require('fs')
const automator = require('miniprogram-automator')

const OUT = 'D:/Projects_Wechat/remora/design/final'
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  const mp = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9420' })
  await mp.redirectTo('/pages/diary/index')
  await wait(800)
  await mp.pageScrollTo(0)
  await wait(300)
  let page = await mp.currentPage()
  console.log('lang', await page.data('lang'))
  await mp.screenshot({ path: `${OUT}/home-en.png` })

  await mp.evaluate(() => {
    const p = getCurrentPages().slice(-1)[0]
    p.selectComponent('#calendar').toggle()
  })
  await wait(700)
  page = await mp.currentPage()
  const expanded = await page.data('calendarExpanded')
  const fab = await page.$('.fab')
  console.log('expanded', expanded, 'fab visible', !!fab)
  await mp.screenshot({ path: `${OUT}/calendar-expanded.png` })

  await mp.evaluate(() => {
    const p = getCurrentPages().slice(-1)[0]
    p.selectComponent('#calendar').toggle()
  })
  await wait(700)
  page = await mp.currentPage()
  console.log('collapsed fab visible', !!(await page.$('.fab')))
  await mp.screenshot({ path: `${OUT}/home-collapsed.png` })

  await (await page.$('.fab')).tap()
  await wait(900)
  page = await mp.currentPage()
  const data = await page.data()
  console.log('editor time', data.time, 'display', data.timeDisplay)
  await mp.screenshot({ path: `${OUT}/editor-en.png` })
  await mp.navigateBack()
  await wait(400)
  mp.disconnect()
})().catch((e) => { console.error(e); process.exit(1) })

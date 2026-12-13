const automator = require('miniprogram-automator')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  const mp = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9420' })
  await mp.reLaunch('/pages/diary/index')
  await wait(500)
  const home = await mp.currentPage()
  await (await home.$('.fab')).tap()
  await wait(900)
  const page = await mp.currentPage()
  console.log('page', page.path)
  const comp = await page.$('mood-selector')
  console.log('component found', !!comp, comp && comp.tagName)
  if (comp) {
    try {
      await comp.callMethod('onPick', { currentTarget: { dataset: { id: 'calm' } } })
      await wait(500)
      console.log('moodId after component call', await page.data('moodId'))
    } catch (e) {
      console.log('component call failed', e.message)
    }
  }
  try {
    await page.callMethod('onMoodChange', { detail: { id: 'happy' } })
    await wait(400)
    console.log('moodId after page call', await page.data('moodId'))
  } catch (e) {
    console.log('page call failed', e.message)
  }
  await mp.screenshot({ path: 'D:/Projects_Wechat/remora/design/mood-probe.png' })
  mp.disconnect()
})().catch((e) => { console.error(e); process.exit(1) })

const fs = require('fs')
const automator = require('miniprogram-automator')

const OUT = 'D:/Projects_Wechat/remora/design/icons8-final-ui'
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
let failures = 0

;(async () => {
  const mp = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9420' })
  const errors = []
  mp.on('console', (m) => { if (m && m.type === 'error') errors.push(JSON.stringify(m.args)) })
  mp.on('exception', (e) => errors.push(JSON.stringify(e)))

  async function snap(name) {
    await mp.screenshot({ path: `${OUT}/${name}.png` })
    console.log('shot', name)
  }

  await mp.reLaunch('/pages/diary/index')
  await wait(900)
  await snap('home')
  const home = await mp.currentPage()
  await (await home.$('.fab')).tap()
  await wait(900)
  await mp.pageScrollTo(0)
  await wait(300)
  await snap('editor-top')
  await mp.pageScrollTo(700)
  await wait(400)
  await snap('editor-tools')
  await mp.navigateBack()
  await wait(500)

  await mp.reLaunch('/pages/profile/index')
  await wait(900)
  await snap('profile-top')
  await mp.pageScrollTo(1000)
  await wait(500)
  await snap('profile-about')
  await mp.pageScrollTo(0)
  await wait(300)

  await mp.reLaunch('/pages/wellbeing/index')
  await wait(900)
  await snap('wellbeing')

  await mp.reLaunch('/pages/insights/index')
  await wait(900)
  await snap('insights')

  await mp.reLaunch('/pages/diary/index')
  await wait(600)
  await mp.navigateTo('/pages/detail/index?id=seed-01')
  await wait(900)
  await snap('detail-ai')
  await mp.navigateBack()
  await wait(500)
  await mp.navigateTo('/pages/detail/index?id=seed-18')
  await wait(1000)
  await snap('detail-video')
  await mp.navigateBack()
  await wait(500)

  await mp.navigateTo('/pages/search/index')
  await wait(800)
  await snap('search')
  await mp.navigateBack()
  await wait(500)

  await mp.navigateTo('/pages/recycle/index')
  await wait(800)
  await snap('recycle')
  await mp.navigateBack()
  await wait(500)

  await mp.navigateTo('/pages/companion/index')
  await wait(900)
  await snap('companion')
  await mp.navigateBack()
  await wait(500)

  await mp.navigateTo('/pages/handwriting/index')
  await wait(900)
  await snap('handwriting')
  await mp.navigateBack()
  await wait(500)

  await mp.navigateTo('/pages/welcome/index')
  await wait(800)
  await snap('welcome')
  await mp.navigateBack()
  await wait(500)

  await mp.navigateTo('/pages/privacy/index')
  await wait(800)
  await snap('privacy')

  if (errors.length) {
    failures += 1
    console.log('ERRORS', errors.slice(0, 5).join(' | '))
  } else {
    console.log('no runtime errors')
  }
  await mp.reLaunch('/pages/diary/index')
  await wait(600)
  mp.disconnect()
  console.log(`icons8 UI tour: ${failures} failed`)
  if (failures) process.exitCode = 1
})().catch((e) => { console.error(e); process.exit(1) })

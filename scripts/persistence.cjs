const fs = require('fs')
const automator = require('miniprogram-automator')

const OUT = 'D:/Projects_Wechat/remora/design/e2e'
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const failures = []
const errors = []

function check(condition, label, extra) {
  if (condition) console.log(`PASS ${label}`)
  else {
    failures.push(label)
    console.log(`FAIL ${label}${extra ? ` :: ${extra}` : ''}`)
  }
}

function todayKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

;(async () => {
  const mp = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9420' })
  mp.on('console', (msg) => { if (msg && msg.type === 'error') errors.push(JSON.stringify(msg.args)) })
  mp.on('exception', (err) => errors.push(JSON.stringify(err)))
  await wait(1200)
  const page = await mp.currentPage()
  const data = await page.data()
  const settings = await mp.evaluate(() => wx.getStorageSync('remora.v1.settings') || {})
  const entries = await mp.evaluate(() => wx.getStorageSync('remora.v1.entries') || [])
  const moods = await mp.evaluate(() => wx.getStorageSync('remora.v1.moods') || [])
  const session = await mp.evaluate(() => wx.getStorageSync('remora.v1.session') || null)
  const user = await mp.evaluate(() => wx.getStorageSync('remora.v1.user') || null)
  const audio = entries.flatMap((e) => e.media || []).find((m) => m.type === 'audio')
  const seed = entries.find((e) => e.id === 'seed-01')
  const audioOk = audio ? await mp.evaluate((path) => {
    try {
      const bytes = new Uint8Array(wx.getFileSystemManager().readFileSync(path).slice(0, 4))
      return String.fromCharCode(...bytes) === 'RIFF'
    } catch (e) { return false }
  }, audio.path) : false

  check(page.path === 'pages/diary/index', 'app restarts on the diary home')
  check(settings.language === 'zh-CN', 'manual Chinese language survives restart')
  check(data.lang === 'zh-CN' && data.tr.nav.diary === '日记', 'restarted UI is in Simplified Chinese')
  check(data.selectedDate === todayKey(), 'restart returns the diary to today')
  check((data.entries || []).length === 3, 'today still shows its three seeded pages')
  check(entries.length === 22, 'all demo pages survive restart', String(entries.length))
  check(moods.length > 0, 'mood history survives restart', String(moods.length))
  check(!!session && !!user, 'mock session and user persist across restart')
  check(!!seed && seed.title === 'Morning light', 'diary content language is unchanged by the UI language')
  check(!!audio && audioOk, 'local voice note reference is still valid after restart')
  check(!!data.tr.home.entriesDay && data.tr.home.entriesDay === '这一天的记录', 'home labels are localized after restart')
  await mp.screenshot({ path: `${OUT}/restart-zh-home.png` })
  console.log('captured restart-zh-home.png')

  // Switch back to English through the profile action sheet
  await mp.redirectTo('/pages/profile/index')
  await wait(700)
  await mp.mockWxMethod('showActionSheet', { tapIndex: 1, errMsg: 'showActionSheet:ok' })
  const profile = await mp.currentPage()
  const rows = await profile.$$('.menu-row')
  await rows[0].tap()
  await wait(800)
  await mp.restoreWxMethod('showActionSheet')
  const profileData = await (await mp.currentPage()).data()
  const settings2 = await mp.evaluate(() => wx.getStorageSync('remora.v1.settings') || {})
  check(profileData.lang === 'en' && settings2.language === 'en', 'language can be switched back after restart')
  await mp.screenshot({ path: `${OUT}/restart-profile-en.png` })
  await mp.redirectTo('/pages/diary/index')
  await wait(900)
  const homePage = await mp.currentPage()
  check((await homePage.data('lang')) === 'en', 'home updates to English after switching')
  await mp.screenshot({ path: `${OUT}/restart-en-home.png` })

  check(errors.length === 0, 'no runtime errors during restart verification', errors.slice(0, 3).join(' | '))
  mp.disconnect()
  console.log(`\nPersistence: ${failures.length} failed`)
  if (failures.length) process.exitCode = 1
})().catch((err) => { console.error(err); process.exit(1) })

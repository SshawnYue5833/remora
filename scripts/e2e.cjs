const fs = require('fs')
const automator = require('miniprogram-automator')

const OUT = 'D:/Projects_Wechat/remora/design/e2e'
fs.mkdirSync(OUT, { recursive: true })
const WS = 'ws://127.0.0.1:9420'
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const failures = []
const consoleErrors = []
let mp

function check(condition, label, extra) {
  if (condition) {
    console.log(`PASS ${label}`)
  } else {
    failures.push(label)
    console.log(`FAIL ${label}${extra ? ` :: ${extra}` : ''}`)
  }
}

async function snap(name) {
  await mp.screenshot({ path: `${OUT}/${name}.png` })
}

async function pageNow() {
  return mp.currentPage()
}

async function waitFor(fn, label, tries = 40, interval = 150) {
  for (let i = 0; i < tries; i += 1) {
    if (await fn()) return true
    await wait(interval)
  }
  throw new Error(`Timed out: ${label}`)
}

async function go(route, kind, selector) {
  if (kind === 'reLaunch') await mp.reLaunch(route)
  else if (kind === 'redirect') await mp.redirectTo(route)
  else if (kind === 'navigate') await mp.navigateTo(route)
  await wait(700)
  if (selector) {
    const page = await pageNow()
    await waitFor(async () => !!(await page.$(selector)), selector)
  }
  return pageNow()
}

async function home() {
  await go('/pages/diary/index', 'reLaunch')
  await wait(500)
  return pageNow()
}

async function storageEntries() {
  return mp.evaluate(() => wx.getStorageSync('remora.v1.entries') || [])
}

async function storageMoods() {
  return mp.evaluate(() => wx.getStorageSync('remora.v1.moods') || [])
}

async function settings() {
  return mp.evaluate(() => wx.getStorageSync('remora.v1.settings') || {})
}

async function input(selector, value) {
  const page = await pageNow()
  const el = await page.$(selector)
  if (!el) throw new Error(`Input not found: ${selector}`)
  await el.input(value)
  await wait(150)
}

async function tap(selector, index = 0) {
  const page = await pageNow()
  const els = await page.$$(selector)
  if (!els || !els.length) throw new Error(`Tap target not found: ${selector}`)
  const el = els[index]
  if (!el) throw new Error(`Tap target index missing: ${selector}[${index}]`)
  await el.tap()
  await wait(200)
}

async function cardByText(selector, text) {
  const page = await pageNow()
  const cards = await page.$$(selector)
  for (const card of cards) {
    const value = await card.text()
    if (value.includes(text)) return card
  }
  return null
}

async function mockModalConfirm() {
  await mp.mockWxMethod('showModal', { confirm: true, cancel: false, errMsg: 'showModal:ok' })
}
async function restoreModal() {
  await mp.restoreWxMethod('showModal')
}

async function createTextEntry(title, body) {
  await home()
  await tap('.fab')
  await waitFor(async () => !!(await (await pageNow()).$('.title-input')), 'editor title')
  await input('.title-input', title)
  await input('.ruled-textarea', body)
  const moodPicked = await mp.evaluate(() => {
    const page = getCurrentPages().slice(-1)[0]
    const picker = page.selectComponent('#moodPicker')
    if (!picker) return false
    picker.onPick({ currentTarget: { dataset: { id: 'calm' } } })
    return true
  })
  check(moodPicked, 'mood selector component is reachable')
  await wait(300)
  check((await (await pageNow()).data('moodId')) === 'calm', 'mood selector emits a change to the page')
  await tap('.fav-toggle')
  await snap('editor-filled')
  await tap('.save-btn')
  await wait(1000)
  const page = await pageNow()
  check(page.path === 'pages/diary/index', 'saving a new page returns to the diary')
  const entries = await storageEntries()
  const entry = entries.find((e) => e.title === title && !e.deletedAt)
  check(!!entry, 'new entry is persisted locally')
  check(!!entry && entry.moodId === 'calm', 'new entry keeps the selected mood')
  check(!!entry && entry.favorite === true, 'new entry keeps the favorite state')
  check(!!entry && entry.body === body, 'new entry keeps the original body')
  return entry
}

async function run() {
  mp = await automator.connect({ wsEndpoint: WS })
  mp.on('console', (msg) => {
    const type = msg && msg.type
    if (type === 'error') consoleErrors.push(JSON.stringify(msg.args))
  })
  mp.on('exception', (err) => consoleErrors.push(JSON.stringify(err)))

  await pageNow()
  const seeded = await storageEntries()
  check(seeded.length === 22, 'demo seed has 22 pages', String(seeded.length))
  check(seeded.filter((e) => e.deletedAt).length === 2, 'demo seed includes two deleted pages')
  const seedAudio = seeded.flatMap((e) => e.media || []).find((m) => m.type === 'audio')
  check(!!seedAudio, 'demo seed includes a voice note')
  if (seedAudio) {
    const audioOk = await mp.evaluate((path) => {
      try {
        const fs = wx.getFileSystemManager()
        const header = fs.readFileSync(path)
        const bytes = new Uint8Array(header.slice(0, 4))
        return String.fromCharCode(...bytes) === 'RIFF'
      } catch (e) {
        return false
      }
    }, seedAudio.path)
    check(audioOk, 'seeded voice note exists as a local WAV file')
  }

  // Calendar interactions through the component's public handlers
  await home()
  const initialDate = (await (await pageNow()).data()).selectedDate
  const past = new Date()
  past.setDate(past.getDate() - 3)
  const pastKey = `${past.getFullYear()}-${String(past.getMonth() + 1).padStart(2, '0')}-${String(past.getDate()).padStart(2, '0')}`
  const pickedDate = await mp.evaluate((key) => {
    const page = getCurrentPages().slice(-1)[0]
    const calendar = page.selectComponent('#calendar')
    if (!calendar) return false
    calendar.onPick({ currentTarget: { dataset: { key } } })
    return true
  }, pastKey)
  check(pickedDate, 'calendar component is reachable')
  await wait(600)
  let homeData = await (await pageNow()).data()
  check(homeData.selectedDate === pastKey, 'calendar date selection updates the page')
  check((homeData.entries || []).length === 0, 'calendar date selection updates the timeline')
  await mp.evaluate(() => {
    const page = getCurrentPages().slice(-1)[0]
    page.selectComponent('#calendar').onToday()
  })
  await wait(600)
  homeData = await (await pageNow()).data()
  check(homeData.selectedDate === initialDate, 'today shortcut returns to today')
  const weekMoved = await mp.evaluate(() => {
    const page = getCurrentPages().slice(-1)[0]
    const calendar = page.selectComponent('#calendar')
    const before = calendar.data.viewDate
    calendar.onNext()
    const after = calendar.data.viewDate
    calendar.onPrev()
    return { before, after }
  })
  check(weekMoved.before !== weekMoved.after, 'week arrows move the week strip')
  await mp.evaluate(() => {
    const page = getCurrentPages().slice(-1)[0]
    page.selectComponent('#calendar').toggle()
  })
  await wait(500)
  const monthState = await mp.evaluate(() => {
    const page = getCurrentPages().slice(-1)[0]
    const calendar = page.selectComponent('#calendar')
    return { expanded: calendar.data.expanded, title: calendar.data.monthTitle }
  })
  check(monthState.expanded === true, 'calendar expands to the month grid')
  await snap('calendar-month')
  await mp.evaluate(() => {
    const page = getCurrentPages().slice(-1)[0]
    page.selectComponent('#calendar').onToday()
    page.selectComponent('#calendar').toggle()
  })
  await wait(400)
  await snap('diary-today')

  const suffix = Date.now().toString().slice(-6)
  const textTitle = `E2E memory ${suffix}`
  const textBody = `A small automated memory ${suffix}. The kitchen was warm.`
  const entry = await createTextEntry(textTitle, textBody)
  if (!entry) throw new Error('entry creation failed')

  const homePage = await pageNow()
  const dayEntries = (await homePage.data('entries')) || []
  check(dayEntries.some((e) => e.id === entry.id), 'new entry appears on the selected day')
  await snap('diary-with-new-entry')

  // Search the new entry
  await go('/pages/search/index', 'navigate', '.search-input')
  await input('.search-input', `E2E memory ${suffix}`)
  await wait(500)
  let searchPage = await pageNow()
  let results = (await searchPage.data('results')) || []
  check(results.length === 1 && results[0].id === entry.id, 'search finds the new page by title')
  await tap('.filter-btn')
  await wait(400)
  await tap('.media-filter', 1)
  await tap('.sheet-apply')
  await wait(500)
  searchPage = await pageNow()
  check((await searchPage.data('filterCount')) === 1, 'search filter count updates')
  await tap('.reset-link')
  await wait(400)
  await snap('search-results')
  check((await (await pageNow()).data('filterCount')) === 0, 'search filters can be reset')

  // Detail + AI
  await go(`/pages/detail/index?id=${entry.id}`, 'navigate', '.ai-gen-btn')
  await snap('detail-before-ai')
  await tap('.ai-gen-btn')
  await waitFor(async () => {
    const page = await pageNow()
    const data = await page.data()
    return !!data.ai
  }, 'AI analysis', 30, 200)
  let detailPage = await pageNow()
  let detail = await detailPage.data()
  check(!!detail.ai && !!detail.ai.summary, 'AI insights are generated')
  check(detail.entry.body === textBody, 'AI does not overwrite the original text')
  check((await storageEntries()).find((e) => e.id === entry.id).ai.summary === detail.ai.summary, 'AI analysis is stored locally')
  await snap('detail-with-ai')
  check(detail.aiOutdated === false, 'new AI analysis is current')

  // Apply refined text explicitly
  await mockModalConfirm()
  await tap('.refined-btn')
  await wait(700)
  await restoreModal()
  detailPage = await pageNow()
  detail = await detailPage.data()
  check(detail.entry.body === detail.ai.refinedText, 'refined text is applied only after confirmation')
  check(detail.aiOutdated === true, 'applying refined text marks the reflection outdated')

  // Edit and verify outdated analysis
  const actions = await detailPage.$$('.icon-btn')
  check(actions.length === 3, 'detail exposes favorite, edit and delete actions')
  await actions[1].tap()
  await wait(800)
  const editedBody = `${textBody} Edited in the E2E flow.`
  await input('.ruled-textarea', editedBody)
  await tap('.save-btn')
  await wait(1000)
  detailPage = await pageNow()
  check(detailPage.path === 'pages/detail/index', 'saving an edit returns to the detail page')
  detail = await detailPage.data()
  check(detail.entry.body === editedBody, 'edited body is persisted')
  check(detail.aiOutdated === true, 'editing a page marks its AI reflection outdated')

  // Soft delete + restore
  await mockModalConfirm()
  await tap('.icon-btn', 2)
  await wait(900)
  await restoreModal()
  check((await pageNow()).path !== 'pages/detail/index', 'deleting leaves the detail page')
  let all = await storageEntries()
  check(!!all.find((e) => e.id === entry.id && e.deletedAt), 'deleted page is soft deleted')
  await go('/pages/recycle/index', 'navigate', '.recycle-card')
  const recycleCard = await cardByText('.recycle-card', textTitle)
  check(!!recycleCard, 'deleted page appears in the recycle bin')
  const recycleButtons = await recycleCard.$$('.btn')
  await recycleButtons[0].tap()
  await wait(800)
  all = await storageEntries()
  check(!!all.find((e) => e.id === entry.id && !e.deletedAt), 'restored page is active again')

  // Delete permanently
  await go(`/pages/detail/index?id=${entry.id}`, 'navigate', '.top-actions')
  await mockModalConfirm()
  await tap('.icon-btn', 2)
  await wait(900)
  await restoreModal()
  await go('/pages/recycle/index', 'navigate', '.recycle-card')
  const permanentCard = await cardByText('.recycle-card', textTitle)
  check(!!permanentCard, 'deleted page is back in the recycle bin')
  const permanentButtons = await permanentCard.$$('.btn')
  await mockModalConfirm()
  await permanentButtons[1].tap()
  await wait(900)
  await restoreModal()
  all = await storageEntries()
  check(!all.some((e) => e.id === entry.id), 'permanent deletion removes the page')
  await snap('recycle-cleaned')

  // Wellbeing check-in
  const moodsBefore = await storageMoods()
  await go('/pages/wellbeing/index', 'redirect', '.check-btn')
  const selectedMoodOk = await mp.evaluate(() => {
    const page = getCurrentPages().slice(-1)[0]
    const picker = page.selectComponent('#moodPicker')
    if (!picker) return false
    picker.onPick({ currentTarget: { dataset: { id: 'happy' } } })
    return true
  })
  check(selectedMoodOk, 'wellbeing mood selector is reachable')
  await wait(300)
  await tap('.check-btn')
  await wait(700)
  const moodsAfter = await storageMoods()
  check(moodsAfter.length === moodsBefore.length + 1, 'mood check-in is stored')
  const wellbeingPage = await pageNow()
  const todayRecords = (await wellbeingPage.data('todayRecords')) || []
  check(todayRecords.length > 0, 'today check-ins are shown')
  await snap('wellbeing-checked-in')
  await tap('.prompt-write')
  await wait(800)
  const promptEditor = await pageNow()
  check(promptEditor.path === 'pages/editor/index', 'a reflection prompt opens the editor')
  const promptBody = await promptEditor.data('body')
  check(!!promptBody, 'reflection prompt pre-fills the page')
  await mp.navigateBack()
  await wait(600)

  // Companion
  await go('/pages/companion/index', 'navigate', '.chat-input-wrap')
  await input('input', 'I feel a little tired today but also grateful.')
  await tap('.send-btn')
  await wait(1300)
  const companionPage = await pageNow()
  const messages = (await companionPage.data('messages')) || []
  check(messages.length >= 3, 'companion conversation grows')
  check(messages[messages.length - 1].role === 'companion', 'companion replies locally')
  await snap('companion-replied')

  // Insights and profile
  await go('/pages/insights/index', 'redirect', '.chart-card')
  await snap('insights-populated')
  await go('/pages/profile/index', 'redirect', '.menu-card')

  // Profile language switch (mock the native action sheet)
  await mp.mockWxMethod('showActionSheet', { tapIndex: 0, errMsg: 'showActionSheet:ok' })
  const profileRows = await (await pageNow()).$$('.menu-row')
  await profileRows[0].tap()
  await wait(800)
  let profileData = await (await pageNow()).data()
  check(profileData.lang === 'zh-CN' && profileData.tr.nav.profile === '我的', 'profile switches to Simplified Chinese immediately')
  let currentSettings = await settings()
  check(currentSettings.language === 'zh-CN', 'language choice is persisted')
  await snap('profile-zh')
  await mp.restoreWxMethod('showActionSheet')

  // Back to English through the same selector
  await mp.mockWxMethod('showActionSheet', { tapIndex: 1, errMsg: 'showActionSheet:ok' })
  const profileRows2 = await (await pageNow()).$$('.menu-row')
  await profileRows2[0].tap()
  await wait(800)
  profileData = await (await pageNow()).data()
  check(profileData.lang === 'en' && profileData.tr.nav.profile === 'Profile', 'profile switches back to English immediately')
  await mp.restoreWxMethod('showActionSheet')
  await snap('profile-en')

  // Welcome language chips
  await go('/pages/welcome/index', 'navigate', '.w-lang')
  await tap('.w-lang', 0)
  await wait(500)
  let welcomeData = await (await pageNow()).data()
  check(welcomeData.lang === 'zh-CN' && welcomeData.tr.welcome.title === '欢迎来到 Remora', 'welcome language chip switches to Chinese')
  await snap('welcome-zh')
  await tap('.w-lang', 1)
  await wait(500)
  welcomeData = await (await pageNow()).data()
  check(welcomeData.lang === 'en' && welcomeData.tr.welcome.title === 'Welcome to Remora', 'welcome language chip switches back to English')
  await mp.navigateBack()
  await wait(500)

  // Handwriting -> local media -> purge
  await home()
  await tap('.fab')
  await wait(800)
  await mp.pageScrollTo(700)
  await wait(400)
  await tap('.media-action', 3)
  await wait(900)
  const handPage = await pageNow()
  check(handPage.path === 'pages/handwriting/index', 'handwriting page opens from the editor')
  const pad = await handPage.$('#pad')
  check(!!pad, 'handwriting canvas exists')
  const offset = await pad.offset()
  const x = Math.round(Number(offset.left) + 90)
  const y = Math.round(Number(offset.top) + 120)
  await pad.touchstart({ touches: [{ clientX: x, clientY: y, pageX: x, pageY: y }] })
  await pad.touchmove({ touches: [{ clientX: x + 90, clientY: y + 60, pageX: x + 90, pageY: y + 60 }] })
  await pad.touchmove({ touches: [{ clientX: x + 160, clientY: y + 30, pageX: x + 160, pageY: y + 30 }] })
  await pad.touchend({ touches: [], changeTouches: [{ clientX: x + 160, clientY: y + 30 }] })
  await wait(500)
  const hasInk = await handPage.data('hasInk')
  check(hasInk === true, 'handwriting captures touch strokes')
  await snap('handwriting-ink')
  await tap('.hand-save')
  await wait(1200)
  const editorAfterHand = await pageNow()
  check(editorAfterHand.path === 'pages/editor/index', 'saving handwriting returns to the editor')
  let editorData = await editorAfterHand.data()
  check((editorData.media || []).length === 1 && editorData.media[0].type === 'handwriting', 'handwriting is attached to the page')
  const handPath = editorData.media[0].path
  const handExists = await mp.evaluate((path) => {
    try { wx.getFileSystemManager().accessSync(path); return true } catch (e) { return false }
  }, handPath)
  check(handExists, 'handwriting image is copied to persistent local storage')
  const handTitle = `E2E handwriting ${suffix}`
  await mp.pageScrollTo(0)
  await wait(300)
  await input('.title-input', handTitle)
  await tap('.save-btn')
  await wait(1000)
  all = await storageEntries()
  const handEntry = all.find((e) => e.title === handTitle)
  check(!!handEntry && handEntry.media[0].storage === 'local', 'handwriting page is saved with a local media reference')

  // Delete the handwriting entry permanently and verify local file removal
  await go(`/pages/detail/index?id=${handEntry.id}`, 'navigate', '.top-actions')
  await mockModalConfirm()
  await tap('.icon-btn', 2)
  await wait(900)
  await restoreModal()
  await go('/pages/recycle/index', 'navigate', '.recycle-card')
  const handCard = await cardByText('.recycle-card', handTitle)
  check(!!handCard, 'handwriting page appears in the recycle bin')
  const handButtons = await handCard.$$('.btn')
  await mockModalConfirm()
  await handButtons[1].tap()
  await wait(900)
  await restoreModal()
  const handGone = await mp.evaluate((path) => {
    try { wx.getFileSystemManager().accessSync(path); return false } catch (e) { return true }
  }, handPath)
  check(handGone, 'permanent deletion removes the local handwriting file')

  // Reset demo data through the UI
  await go('/pages/profile/index', 'redirect', '.menu-card')
  await mockModalConfirm()
  await tap('.danger-row')
  await wait(1200)
  await restoreModal()
  all = await storageEntries()
  check(all.length === 22, 'reset restores the demo seed', String(all.length))
  currentSettings = await settings()
  check(currentSettings.language === 'en', 'reset keeps the chosen language')
  await home()
  await snap('diary-after-reset')

  // Leave the app in Chinese for the restart-persistence test
  await go('/pages/profile/index', 'redirect', '.menu-card')
  await mp.mockWxMethod('showActionSheet', { tapIndex: 0, errMsg: 'showActionSheet:ok' })
  const finalRows = await (await pageNow()).$$('.menu-row')
  await finalRows[0].tap()
  await wait(800)
  await mp.restoreWxMethod('showActionSheet')
  check((await (await pageNow()).data('lang')) === 'zh-CN', 'final language set to Chinese for restart test')
  currentSettings = await settings()
  check(currentSettings.language === 'zh-CN', 'manual Chinese choice is persisted before restart')
  await home()
  await snap('diary-zh')

  // Leave the delivered state in English.
  await go('/pages/profile/index', 'redirect', '.menu-card')
  await mp.mockWxMethod('showActionSheet', { tapIndex: 1, errMsg: 'showActionSheet:ok' })
  const restoreRows = await (await pageNow()).$$('.menu-row')
  await restoreRows[0].tap()
  await wait(800)
  await mp.restoreWxMethod('showActionSheet')
  check((await (await pageNow()).data('lang')) === 'en', 'final app state is left in English')
  await snap('profile-final-en')
  await home()

  check(consoleErrors.length === 0, 'no runtime console errors during E2E', consoleErrors.slice(0, 3).join(' | '))
  mp.disconnect()

  console.log(`\nE2E: ${failures.length} failed`)
  if (failures.length) {
    failures.forEach((f) => console.log(' -', f))
    process.exitCode = 1
  }
}

run().catch(async (err) => {
  console.error('FATAL', err)
  try { if (mp) mp.disconnect() } catch (e) {}
  process.exit(1)
})

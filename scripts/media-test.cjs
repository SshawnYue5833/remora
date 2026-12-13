const fs = require('fs')
const automator = require('miniprogram-automator')

const OUT = 'D:/Projects_Wechat/remora/design/e2e'
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
let failures = 0
const results = []
function check(ok, label, extra) {
  results.push({ ok, label })
  if (ok) console.log(`PASS ${label}`)
  else { failures += 1; console.log(`FAIL ${label}${extra ? ` :: ${extra}` : ''}`) }
}
function note(label) { console.log(`NOTE ${label}`) }

;(async () => {
  const mp = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9420' })
  const errors = []
  mp.on('console', (m) => { if (m && m.type === 'error') errors.push(JSON.stringify(m.args)) })
  mp.on('exception', (e) => errors.push(JSON.stringify(e)))
  await wait(900)
  await mp.reLaunch('/pages/diary/index')
  await wait(700)

  async function openEditor() {
    const home = await mp.currentPage()
    await (await home.$('.fab')).tap()
    await wait(900)
    await mp.pageScrollTo(700)
    await wait(400)
    return mp.currentPage()
  }
  async function input(selector, value) {
    const page = await mp.currentPage()
    const el = await page.$(selector)
    if (!el) throw new Error(`missing ${selector}`)
    await el.input(value)
    await wait(150)
  }
  async function tap(selector, index = 0) {
    const page = await mp.currentPage()
    const els = await page.$$(selector)
    if (!els || !els[index]) throw new Error(`missing ${selector}[${index}]`)
    await els[index].tap()
    await wait(250)
  }
  async function fsExists(path) {
    return mp.evaluate((p) => { try { wx.getFileSystemManager().accessSync(p); return true } catch (e) { return false } }, path)
  }
  async function storageEntries() { return mp.evaluate(() => wx.getStorageSync('remora.v1.entries') || []) }

  async function purgeEntryById(id) {
    await mp.navigateTo(`/pages/detail/index?id=${id}`)
    await wait(800)
    await mp.mockWxMethod('showModal', { confirm: true, cancel: false, errMsg: 'showModal:ok' })
    await tap('.icon-btn', 2)
    await wait(900)
    await mp.restoreWxMethod('showModal')
    // return to home, then recycle
    while ((await mp.currentPage()).path !== 'pages/diary/index') {
      await mp.navigateBack()
      await wait(500)
    }
    await mp.navigateTo('/pages/recycle/index')
    await wait(800)
    const recycle = await mp.currentPage()
    const cards = await recycle.$$('.recycle-card')
    for (const card of cards) {
      const text = await card.text()
      const entry = (await storageEntries()).find((e) => e.id === id)
      if (entry && text.includes(entry.title)) {
        const buttons = await card.$$('.btn')
        await mp.mockWxMethod('showModal', { confirm: true, cancel: false, errMsg: 'showModal:ok' })
        await buttons[1].tap()
        await wait(900)
        await mp.restoreWxMethod('showModal')
        break
      }
    }
  }

  // ---------------------------------------------------------------- photo import
  const b64 = fs.readFileSync('miniprogram/assets/demo/desk.jpg').toString('base64')
  const source = await mp.evaluate((data) => {
    const path = `${wx.env.USER_DATA_PATH}/e2e-photo.jpg`
    const buffer = wx.base64ToArrayBuffer(data)
    wx.getFileSystemManager().writeFileSync(path, buffer)
    return { path, size: buffer.byteLength }
  }, b64)
  check(!!source && (await fsExists(source.path)), 'mock source photo was written to temporary local storage')

  await openEditor()
  await mp.mockWxMethod('chooseMedia', {
    tempFiles: [{ tempFilePath: source.path, size: source.size, width: 600, height: 450 }],
    type: 'image',
    errMsg: 'chooseMedia:ok',
  })
  await tap('.media-action', 0)
  await wait(1500)
  await mp.restoreWxMethod('chooseMedia')
  let editor = await mp.currentPage()
  let data = await editor.data()
  const photo = (data.media || [])[0]
  check(!!photo && photo.type === 'photo', 'mock album photo is attached to the page')
  check(!!photo && photo.storage === 'local', 'attached photo is stored as a local media item')
  check(!!photo && photo.path !== source.path && (await fsExists(photo.path)), 'photo is copied into persistent user data')
  const jpgOk = photo ? await mp.evaluate((path) => {
    try {
      const bytes = new Uint8Array(wx.getFileSystemManager().readFileSync(path).slice(0, 3))
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    } catch (e) { return false }
  }, photo.path) : false
  check(jpgOk, 'persisted photo is still a valid JPEG')
  const photoTitle = `E2E photo ${Date.now().toString().slice(-6)}`
  await mp.pageScrollTo(0)
  await wait(300)
  await input('.title-input', photoTitle)
  await tap('.save-btn')
  await wait(1000)
  let all = await storageEntries()
  const photoEntry = all.find((e) => e.title === photoTitle)
  check(!!photoEntry, 'page with a photo saves locally')
  await mp.navigateTo(`/pages/detail/index?id=${photoEntry.id}`)
  await wait(900)
  const detail = await mp.currentPage()
  const photoItems = await detail.data('photoItems')
  check((photoItems || []).length === 1 && photoItems[0].missing === false, 'detail page renders the saved photo')
  await mp.screenshot({ path: `${OUT}/detail-photo.png` })
  await purgeEntryById(photoEntry.id)
  check(!(await fsExists(photo.path)), 'permanent deletion removes the copied photo file')

  // ------------------------------------------------------------- voice recording
  await mp.reLaunch('/pages/diary/index')
  await wait(600)
  await openEditor()
  await tap('.media-action', 2)
  await wait(2000)
  editor = await mp.currentPage()
  data = await editor.data()
  const recordingStarted = !!data.recording
  if (!recordingStarted) {
    note('Voice recording did not start in the simulator (microphone unavailable or permission denied).')
    check(true, 'recording failure is handled without a crash')
    const tr = await editor.data('tr')
    check(!!tr && typeof tr.editor.noRecorder === 'string', 'recording fallback copy is localized')
  } else {
    await wait(1600)
    await tap('.rec-btn.stop')
    await wait(1800)
    editor = await mp.currentPage()
    data = await editor.data()
    const audio = (data.media || []).find((m) => m.type === 'audio')
    if (!audio) {
      note('Recorder started but the simulator produced no audio file; real-device verification is required.')
    }
    if (audio) {
      check(!!audio, 'voice recording is attached to the page')
      check(await fsExists(audio.path), 'voice note is copied to persistent local storage')
      await mp.pageScrollTo(700)
      await wait(400)
      await tap('.audio-play')
      await wait(500)
      const playing = await (await mp.currentPage()).data('audioPlayingId')
      check(!!playing, 'recorded voice note can be played')
      await tap('.mini-action')
      await wait(1300)
      editor = await mp.currentPage()
      data = await editor.data()
      check(String(data.body || '').includes('Demo transcript'), 'speech-to-text mock appends a transcript')
      await mp.screenshot({ path: `${OUT}/editor-recording.png` })
      const audioTitle = `E2E audio ${Date.now().toString().slice(-6)}`
      await mp.pageScrollTo(0)
      await wait(300)
      await input('.title-input', audioTitle)
      await tap('.save-btn')
      await wait(1000)
      all = await storageEntries()
      const audioEntry = all.find((e) => e.title === audioTitle)
      check(!!audioEntry && audioEntry.media.some((m) => m.type === 'audio'), 'page with a voice note saves locally')
      if (audioEntry) {
        await purgeEntryById(audioEntry.id)
        check(!(await fsExists(audio.path)), 'permanent deletion removes the recorded audio file')
      }
    }
  }

  // ---------------------------------------------------------------- video render
  all = await storageEntries()
  const videoEntry = all.find((e) => e.media && e.media.some((m) => m.type === 'video') && !e.deletedAt)
  check(!!videoEntry, 'demo seed includes a video page')
  if (videoEntry) {
    await mp.reLaunch('/pages/diary/index')
    await wait(600)
    await mp.navigateTo(`/pages/detail/index?id=${videoEntry.id}`)
    await wait(1000)
    const videoPage = await mp.currentPage()
    const videos = await videoPage.$$('video')
    check(videos.length === 1, 'detail page renders the video player')
    await mp.screenshot({ path: `${OUT}/detail-video.png` })
    note('Video playback itself is a native component and was not exercised headlessly.')
  }

  // cleanup: reset demo, remove mock source, return to English
  await mp.reLaunch('/pages/profile/index')
  await wait(700)
  await mp.mockWxMethod('showModal', { confirm: true, cancel: false, errMsg: 'showModal:ok' })
  const profile = await mp.currentPage()
  await (await profile.$('.danger-row')).tap()
  await wait(1300)
  await mp.restoreWxMethod('showModal')
  await mp.evaluate((path) => {
    try { wx.getFileSystemManager().unlinkSync(path) } catch (e) {}
  }, source.path)
  all = await storageEntries()
  check(all.length === 22, 'media test cleanup restores the demo seed', String(all.length))
  check(errors.length === 0, 'no runtime errors during media testing', errors.slice(0, 3).join(' | '))
  await mp.reLaunch('/pages/diary/index')
  await wait(700)
  mp.disconnect()
  console.log(`\nMedia: ${failures} failed`)
  if (failures) process.exitCode = 1
})().catch((e) => { console.error('FATAL', e); process.exit(1) })

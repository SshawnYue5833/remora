import type { ChatMessage } from '../../src/models/types'
import { authService } from '../../src/services/auth'
import { companionReply } from '../../src/services/companion'
import { KEYS } from '../../src/services/keys'
import { readValue, removeValue, writeValue } from '../../src/services/storage'
import { getLanguage, dict, setNavigationTitle } from '../../src/i18n/index'
import { newId } from '../../src/utils/id'
import { confirmDanger, toastKey } from '../../src/utils/ui'

Page({
  data: {
    tr: {} as any,
    lang: 'zh-CN',
    messages: [] as ChatMessage[],
    input: '',
    sending: false,
  },

  onLoad() {
    const user = authService.currentUser()
    if (!user) {
      wx.reLaunch({ url: '/pages/welcome/index' })
      return
    }
    const lang = getLanguage()
    const tr = dict()
    this.setData({ lang, tr })
    this._unloaded = false
    const stored = readValue<ChatMessage[]>(KEYS.chat, [])
    const messages = stored && stored.length ? stored : [this.greeting(tr)]
    this.setData({ messages })
    if (!stored || !stored.length) this.persist(messages)
    setNavigationTitle('wellbeing.companionTitle')
    this.scrollBottom()
  },

  onUnload() {
    this._unloaded = true
    if (this._replyTimer) clearTimeout(this._replyTimer)
  },

  greeting(tr: any): ChatMessage {
    return {
      id: newId('msg'),
      role: 'companion',
      text: tr.mock.companion.greeting,
      createdAt: Date.now(),
    }
  },

  scrollBottom() {
    setTimeout(() => {
      wx.pageScrollTo({
        selector: '#chat-end',
        duration: 200,
        fail: () => {},
      })
    }, 60)
  },

  persist(messages: ChatMessage[]) {
    try {
      writeValue(KEYS.chat, messages)
    } catch (e) {
      console.error('[companion] persist failed', e)
    }
  },

  onInput(e: any) {
    this.setData({ input: e.detail.value })
  },

  useStarter(e: any) {
    const text = e.currentTarget.dataset.text
    if (text) this.send(text)
  },

  onSend() {
    this.send(this.data.input)
  },

  send(text?: string) {
    if (this.data.sending) return
    const value = String(text === undefined ? this.data.input : text).trim()
    if (!value) return
    const userMessage: ChatMessage = {
      id: newId('msg'),
      role: 'user',
      text: value,
      createdAt: Date.now(),
    }
    const messages = this.data.messages.concat([userMessage])
    this.setData({ messages, input: '', sending: true })
    this.persist(messages)
    this.scrollBottom()

    if (this._replyTimer) clearTimeout(this._replyTimer)
    this._replyTimer = setTimeout(() => {
      if (this._unloaded) return
      const reply = companionReply(value, getLanguage())
      const companionMessage: ChatMessage = {
        id: newId('msg'),
        role: 'companion',
        text: reply.text,
        createdAt: Date.now(),
      }
      const next = messages.concat([companionMessage])
      this.setData({ messages: next, sending: false })
      this.persist(next)
      this.scrollBottom()
    }, 700)
  },

  clearChat() {
    const tr = this.data.tr
    confirmDanger(tr.companion.clearTitle, tr.companion.clearBody, tr.companion.clear).then((ok) => {
      if (!ok) return
      if (this._replyTimer) clearTimeout(this._replyTimer)
      removeValue(KEYS.chat)
      const messages = [this.greeting(tr)]
      this.setData({ messages, sending: false, input: '' })
      this.persist(messages)
      toastKey('companion.clearDone')
      this.scrollBottom()
    })
  },
})

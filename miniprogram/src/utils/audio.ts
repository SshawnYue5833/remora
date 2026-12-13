export interface AudioController {
  toggle(path: string, id: string): void
  stop(): void
  destroy(): void
}

export function createAudioController(
  onChange: (id: string, playing: boolean) => void,
  onError: () => void,
): AudioController {
  let ctx: any = null
  let currentId = ''
  let playing = false

  const ensure = () => {
    if (ctx) return ctx
    ctx = wx.createInnerAudioContext()
    ctx.obeyMuteSwitch = false
    ctx.onPlay(() => {
      playing = true
      onChange(currentId, true)
    })
    ctx.onPause(() => {
      playing = false
      onChange(currentId, false)
    })
    ctx.onStop(() => {
      playing = false
      onChange('', false)
    })
    ctx.onEnded(() => {
      playing = false
      onChange(currentId, false)
    })
    ctx.onError(() => {
      playing = false
      onError()
      onChange('', false)
    })
    return ctx
  }

  return {
    toggle(path: string, id: string) {
      const audio = ensure()
      if (currentId === id && playing) {
        audio.pause()
        return
      }
      if (currentId !== id) {
        currentId = id
        audio.src = path
      }
      audio.play()
    },
    stop() {
      if (ctx) ctx.stop()
      playing = false
      currentId = ''
      onChange('', false)
    },
    destroy() {
      if (ctx) {
        try { ctx.destroy() } catch (e) { /* ignore */ }
      }
      ctx = null
      currentId = ''
      playing = false
    },
  }
}

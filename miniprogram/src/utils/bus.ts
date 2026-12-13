type Handler = (payload?: any) => void

const listeners: Record<string, Handler[]> = {}

export const bus = {
  on(event: string, handler: Handler) {
    if (!listeners[event]) listeners[event] = []
    listeners[event].push(handler)
  },
  off(event: string, handler: Handler) {
    const list = listeners[event]
    if (!list) return
    const index = list.indexOf(handler)
    if (index >= 0) list.splice(index, 1)
  },
  emit(event: string, payload?: any) {
    const list = listeners[event]
    if (!list) return
    list.slice().forEach((handler) => {
      try {
        handler(payload)
      } catch (e) {
        console.error('[bus]', event, e)
      }
    })
  },
}

export function readValue<T>(key: string, fallback: T): T {
  try {
    const value = wx.getStorageSync(key)
    if (value === '' || value === undefined || value === null) return fallback
    return value as T
  } catch (e) {
    console.error('[storage:read]', key, e)
    return fallback
  }
}

export function writeValue(key: string, value: any): void {
  wx.setStorageSync(key, value)
}

export function removeValue(key: string): void {
  try {
    wx.removeStorageSync(key)
  } catch (e) {
    console.error('[storage:remove]', key, e)
  }
}

export function storageBytes(): number {
  try {
    return (wx.getStorageInfoSync().currentSize || 0) * 1024
  } catch (e) {
    return 0
  }
}

export function clearAllKeys(keys: string[]): void {
  keys.forEach(removeValue)
}

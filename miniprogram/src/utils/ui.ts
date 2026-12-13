import { t } from '../i18n/index'

export function toast(title: string, icon: 'none' | 'success' | 'error' = 'none'): void {
  wx.showToast({ title, icon: icon === 'none' ? 'none' : icon, duration: 2200 })
}

export function toastKey(key: string, params?: Record<string, string | number>): void {
  toast(t(key, params))
}

export function modal(options: {
  title: string
  content?: string
  confirmText?: string
  cancelText?: string
  showCancel?: boolean
  danger?: boolean
}): Promise<boolean> {
  return new Promise((resolve) => {
    wx.showModal({
      title: options.title,
      content: options.content || '',
      showCancel: options.showCancel !== false,
      confirmText: options.confirmText || t('common.confirm'),
      cancelText: options.cancelText || t('common.cancel'),
      confirmColor: options.danger ? '#B94C6B' : '#8C7510',
      cancelColor: '#777783',
      success: (res: any) => resolve(!!res.confirm),
      fail: () => resolve(false),
    })
  })
}

export function confirmDanger(title: string, content: string, confirmText?: string): Promise<boolean> {
  return modal({ title, content, confirmText, danger: true })
}

export function isCancelError(err: any): boolean {
  const message = String((err && (err.errMsg || err.message)) || '').toLowerCase()
  return message.includes('cancel')
}

export function isPermissionError(err: any): boolean {
  const message = String((err && (err.errMsg || err.message)) || '').toLowerCase()
  return message.includes('auth') || message.includes('permission') || message.includes('deny')
}

export function permissionHelp(): void {
  modal({
    title: t('editor.permissionNeeded'),
    content: t('editor.permissionBody'),
    confirmText: t('editor.openSettings'),
    cancelText: t('common.cancel'),
  }).then((confirmed) => {
    if (confirmed) {
      wx.openSetting({
        success: () => {},
        fail: () => {},
      })
    }
  })
}

export function handleMediaError(err: any): void {
  if (isCancelError(err)) return
  if (isPermissionError(err)) {
    permissionHelp()
    return
  }
  toastKey('editor.chooseFailed')
}

export function haptic(type: 'light' | 'medium' | 'heavy' = 'light'): void {
  try {
    wx.vibrateShort({ type })
  } catch (e) {
    /* optional */
  }
}

export function copyText(text: string): Promise<boolean> {
  return new Promise((resolve) => {
    wx.setClipboardData({
      data: text,
      success: () => resolve(true),
      fail: () => resolve(false),
    })
  })
}

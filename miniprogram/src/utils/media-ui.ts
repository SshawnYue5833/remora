import { handleMediaError, toastKey } from './ui'

export interface PickedMedia {
  path: string
  size: number
  width: number
  height: number
  durationMs?: number
  thumbPath?: string
}

function normalizeFile(file: any): PickedMedia {
  return {
    path: file.tempFilePath || file.path || '',
    size: file.size || 0,
    width: file.width || 0,
    height: file.height || 0,
    durationMs: file.duration ? Math.round(file.duration * 1000) : undefined,
    thumbPath: file.thumbTempFilePath || undefined,
  }
}

function pickViaMedia(type: 'image' | 'video', count: number): Promise<PickedMedia[]> {
  return new Promise((resolve, reject) => {
    wx.chooseMedia({
      count,
      mediaType: [type],
      sourceType: type === 'video' ? ['album', 'camera'] : ['album', 'camera'],
      maxDuration: 15,
      camera: 'back',
      sizeType: type === 'image' ? ['original', 'compressed'] : undefined,
      success: (res: any) => {
        const files = (res.tempFiles || []).map(normalizeFile).filter((f: PickedMedia) => f.path)
        resolve(files)
      },
      fail: (err: any) => {
        handleMediaError(err)
        reject(err)
      },
    })
  })
}

function pickImagesLegacy(count: number): Promise<PickedMedia[]> {
  return new Promise((resolve, reject) => {
    wx.chooseImage({
      count,
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera'],
      success: (res: any) => {
        resolve((res.tempFilePaths || []).map((path: string) => ({
          path, size: 0, width: 0, height: 0,
        })))
      },
      fail: (err: any) => {
        handleMediaError(err)
        reject(err)
      },
    })
  })
}

function pickVideoLegacy(): Promise<PickedMedia[]> {
  return new Promise((resolve, reject) => {
    wx.chooseVideo({
      sourceType: ['album', 'camera'],
      maxDuration: 15,
      camera: 'back',
      success: (res: any) => resolve([{
        path: res.tempFilePath,
        size: res.size || 0,
        width: res.width || 0,
        height: res.height || 0,
        durationMs: Math.round((res.duration || 0) * 1000),
      }]),
      fail: (err: any) => {
        handleMediaError(err)
        reject(err)
      },
    })
  })
}

export function pickPhotos(count = 9): Promise<PickedMedia[]> {
  if (wx.chooseMedia) return pickViaMedia('image', count)
  return pickImagesLegacy(count)
}

export function pickVideo(): Promise<PickedMedia[]> {
  if (wx.chooseMedia) return pickViaMedia('video', 1)
  return pickVideoLegacy()
}

export function previewMedia(urls: string[], current?: string): void {
  if (!urls.length) return
  wx.previewImage({ urls, current: current || urls[0] })
}

export function previewVideo(path: string): void {
  if (!path) return
  if (wx.previewMedia) {
    wx.previewMedia({ sources: [{ url: path, type: 'video' }] })
    return
  }
  toastKey('errors.unsupported')
}

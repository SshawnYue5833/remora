import type { JournalEntry, MediaItem, MediaType } from '../models/types'
import { newId } from '../utils/id'
import { MEDIA_DIR_NAME } from './keys'

export interface MediaStorageService {
  importTempFile(tempPath: string, type: MediaType, meta?: Partial<MediaItem>): Promise<MediaItem>
  copyToMedia(tempPath: string, extensionHint?: string): Promise<{ path: string; size: number }>
  exists(item: MediaItem): boolean
  remove(item: MediaItem): void
  usageForEntries(entries: JournalEntry[]): { bytes: number; count: number }
  clearAllLocalMedia(): void
  mediaDir(): string
  ensureDemoTone(): string | null
}

const DEFAULT_EXT: Record<MediaType, string> = {
  photo: 'jpg',
  video: 'mp4',
  audio: 'mp3',
  handwriting: 'png',
}

function extensionOf(path: string, fallback: string): string {
  const clean = String(path || '').split('?')[0]
  const match = clean.match(/\.([a-zA-Z0-9]{1,5})$/)
  return match ? match[1].toLowerCase() : fallback
}

function writeString(view: DataView, offset: number, value: string) {
  for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i))
}

function buildDemoTone(): ArrayBuffer {
  const sampleRate = 16000
  const seconds = 6
  const samples = sampleRate * seconds
  const buffer = new ArrayBuffer(44 + samples * 2)
  const view = new DataView(buffer)
  writeString(view, 0, 'RIFF')
  view.setUint32(4, 36 + samples * 2, true)
  writeString(view, 8, 'WAVE')
  writeString(view, 12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeString(view, 36, 'data')
  view.setUint32(40, samples * 2, true)
  const notes = [
    { start: 0.05, freq: 523.25 },
    { start: 1.45, freq: 659.25 },
    { start: 2.85, freq: 783.99 },
  ]
  let offset = 44
  for (let i = 0; i < samples; i += 1) {
    const t = i / sampleRate
    let value = Math.sin(2 * Math.PI * 130.81 * t) * 0.018
    notes.forEach((note) => {
      if (t >= note.start) {
        const dt = t - note.start
        value += Math.sin(2 * Math.PI * note.freq * dt) * Math.exp(-2.3 * dt) * 0.16
      }
    })
    if (t > seconds - 0.5) value *= (seconds - t) / 0.5
    const clamped = Math.max(-1, Math.min(1, value))
    view.setInt16(offset, Math.round(clamped * 32767), true)
    offset += 2
  }
  return buffer
}

class LocalMediaStorageService implements MediaStorageService {
  private dir = `${wx.env.USER_DATA_PATH}/${MEDIA_DIR_NAME}`

  mediaDir(): string {
    return this.dir
  }

  private ensureDir(): void {
    try {
      wx.getFileSystemManager().mkdirSync(this.dir, true)
    } catch (e) {
      // Already exists or cannot be created; copy will surface the real error.
    }
  }

  copyToMedia(tempPath: string, extensionHint?: string): Promise<{ path: string; size: number }> {
    return new Promise((resolve, reject) => {
      this.ensureDir()
      const fs = wx.getFileSystemManager()
      const ext = extensionOf(tempPath, extensionHint || 'dat')
      const id = newId('media')
      const dest = `${this.dir}/${id}.${ext}`
      fs.copyFile({
        srcPath: tempPath,
        destPath: dest,
        success: () => {
          let size = 0
          try {
            size = fs.statSync(dest).size || 0
          } catch (e) {
            size = 0
          }
          resolve({ path: dest, size })
        },
        fail: (err: any) => reject(err),
      })
    })
  }

  async importTempFile(tempPath: string, type: MediaType, meta: Partial<MediaItem> = {}): Promise<MediaItem> {
    const copied = await this.copyToMedia(tempPath, DEFAULT_EXT[type])
    return {
      id: newId('media'),
      type,
      path: copied.path,
      storage: 'local',
      size: copied.size,
      createdAt: Date.now(),
      ...meta,
    }
  }

  exists(item: MediaItem): boolean {
    if (!item) return false
    if (item.storage === 'bundled') return true
    try {
      wx.getFileSystemManager().accessSync(item.path)
      return true
    } catch (e) {
      return false
    }
  }

  remove(item: MediaItem): void {
    if (!item || item.storage !== 'local') return
    const fs = wx.getFileSystemManager()
    const unlink = (path?: string) => {
      if (!path || !path.startsWith(this.dir)) return
      try {
        fs.unlinkSync(path)
      } catch (e) {
        /* already gone */
      }
    }
    unlink(item.path)
    unlink(item.thumbPath)
  }

  usageForEntries(entries: JournalEntry[]): { bytes: number; count: number } {
    const fs = wx.getFileSystemManager()
    let bytes = 0
    let count = 0
    const seen: Record<string, boolean> = {}
    entries.forEach((entry) => {
      entry.media.forEach((item) => {
        if (item.storage !== 'local') return
        ;[item.path, item.thumbPath].forEach((path) => {
          if (!path || seen[path] || !path.startsWith(this.dir)) return
          seen[path] = true
          count += 1
          try {
            bytes += fs.statSync(path).size || 0
          } catch (e) {
            /* missing file */
          }
        })
      })
    })
    return { bytes, count }
  }

  clearAllLocalMedia(): void {
    const fs = wx.getFileSystemManager()
    try {
      const files: string[] = fs.readdirSync(this.dir)
      files.forEach((name) => {
        try {
          fs.unlinkSync(`${this.dir}/${name}`)
        } catch (e) {
          /* ignore */
        }
      })
    } catch (e) {
      /* directory may not exist */
    }
  }

  /** Creates a playable demo voice note in persistent local storage. */
  ensureDemoTone(): string | null {
    this.ensureDir()
    const path = `${this.dir}/demo-voice.wav`
    try {
      wx.getFileSystemManager().accessSync(path)
      return path
    } catch (e) {
      /* create below */
    }
    try {
      const buffer = buildDemoTone()
      wx.getFileSystemManager().writeFileSync(path, buffer)
      return path
    } catch (e) {
      console.error('[media] demo tone failed', e)
      return null
    }
  }
}

export const mediaService: MediaStorageService = new LocalMediaStorageService()

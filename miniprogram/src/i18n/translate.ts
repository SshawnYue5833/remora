import type { Lang } from '../models/types'

export function translate(dict: any, key: string, params?: Record<string, string | number>): string {
  let value: any = dict
  for (const part of key.split('.')) {
    if (value == null) break
    value = value[part]
  }
  if (typeof value !== 'string') {
    return key
  }
  if (!params) return value
  return value.replace(/\{(\w+)\}/g, (match: string, name: string) =>
    params[name] === undefined ? match : String(params[name]),
  )
}

/** Maps a WeChat/system language string to one of Remora's two languages. */
export function mapSystemLanguage(raw?: string): Lang {
  const value = String(raw || '').toLowerCase()
  if (value.startsWith('zh')) return 'zh-CN'
  if (value.startsWith('en')) return 'en'
  return 'zh-CN'
}

/** Small heuristic used by the mock AI and companion, never for UI language. */
export function detectTextLanguage(text: string, fallback: Lang): Lang {
  const cjk = (text.match(/[㐀-鿿]/g) || []).length
  const latin = (text.match(/[A-Za-z]/g) || []).length
  if (cjk === 0 && latin === 0) return fallback
  if (cjk > 0 && cjk >= latin * 0.35) return 'zh-CN'
  return 'en'
}

export function fill(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, name) =>
    params[name] === undefined ? match : String(params[name]),
  )
}

import { mapSystemLanguage } from './translate'
import type { Lang } from '../models/types'

/** Reads the WeChat/system language; defaults to Simplified Chinese. */
export function detectSystemLanguage(): Lang {
  try {
    if (wx.getAppBaseInfo) {
      return mapSystemLanguage(wx.getAppBaseInfo().language)
    }
    return mapSystemLanguage(wx.getSystemInfoSync().language)
  } catch (e) {
    return 'zh-CN'
  }
}

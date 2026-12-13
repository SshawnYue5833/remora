import { en } from './en'
import { zhCN } from './zh-CN'
import type { Lang } from '../../models/types'

export const DICTS: Record<Lang, typeof en> = {
  en,
  'zh-CN': zhCN,
}

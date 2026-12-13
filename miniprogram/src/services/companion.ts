import type { Lang } from '../models/types'
import { DICTS } from '../i18n/locales/index'
import { detectTextLanguage } from '../i18n/translate'

type Category = 'tired' | 'sad' | 'anxious' | 'angry' | 'happy' | 'grateful' | 'lonely' | 'general'

const CATEGORIES: { key: Category; words: string[] }[] = [
  { key: 'tired', words: ['tired', 'exhausted', 'sleepy', 'drained', 'insomnia', '累', '疲惫', '困', '没力气', '睡不着'] },
  { key: 'anxious', words: ['anxious', 'worry', 'worried', 'nervous', 'panic', 'racing', '焦虑', '担心', '紧张', '慌', '乱'] },
  { key: 'sad', words: ['sad', 'cry', 'cried', 'heartbroken', '难过', '伤心', '哭', '低落'] },
  { key: 'angry', words: ['angry', 'mad', 'frustrated', 'annoyed', 'unfair', '生气', '愤怒', '沮丧', '烦'] },
  { key: 'lonely', words: ['lonely', 'alone', 'unseen', '孤独', '孤单', '没人'] },
  { key: 'happy', words: ['happy', 'glad', 'great', 'excited', 'good thing', '开心', '高兴', '兴奋', '好事'] },
  { key: 'grateful', words: ['grateful', 'thankful', 'blessed', '感恩', '感谢', '谢谢'] },
]

function hash(text: string): number {
  let value = 0
  for (let i = 0; i < text.length; i += 1) {
    value = (value * 31 + text.charCodeAt(i)) | 0
  }
  return Math.abs(value)
}

function classify(text: string): Category {
  const value = String(text || '').toLowerCase()
  for (const category of CATEGORIES) {
    if (category.words.some((word) => value.includes(word))) return category.key
  }
  return 'general'
}

/** Deterministic, local-only companion response. Never diagnostic. */
export function companionReply(text: string, uiLanguage: Lang): { text: string; language: Lang } {
  const language = detectTextLanguage(text, uiLanguage)
  const replies = DICTS[language].mock.companion
  const category = classify(text)
  const bucket = replies.replies[category] || replies.replies.general
  const reply = bucket[hash(text) % bucket.length]
  const followup = replies.followups[hash(`${text}|followup`) % replies.followups.length]
  return { text: `${reply}\n\n${followup}`, language }
}

import type { AIAnalysis, AILanguagePreference, JournalEntry, Lang, MoodId } from '../models/types'
import { DICTS } from '../i18n/locales/index'
import { detectTextLanguage } from '../i18n/translate'

export interface AIAnalysisService {
  analyze(entry: JournalEntry, options: { language: AILanguagePreference; uiLanguage: Lang }): Promise<AIAnalysis>
}

function hash(text: string): number {
  let value = 0
  for (let i = 0; i < text.length; i += 1) {
    value = (value * 31 + text.charCodeAt(i)) | 0
  }
  return Math.abs(value)
}

const MOOD_KEYWORDS: { mood: MoodId; words: string[] }[] = [
  { mood: 'anxious', words: ['anxious', 'worry', 'worried', 'nervous', 'panic', '焦虑', '担心', '紧张', '慌'] },
  { mood: 'sad', words: ['sad', 'cry', 'cried', 'down', 'lonely', '难过', '伤心', '哭', '低落', '孤单'] },
  { mood: 'tired', words: ['tired', 'exhausted', 'sleepy', 'drained', 'insomnia', '累', '疲惫', '困', '没力气'] },
  { mood: 'frustrated', words: ['angry', 'mad', 'frustrated', 'annoyed', 'unfair', '生气', '愤怒', '沮丧', '烦躁'] },
  { mood: 'excited', words: ['excited', 'can not wait', "can't wait", 'amazing', '兴奋', '期待', '太棒'] },
  { mood: 'grateful', words: ['grateful', 'thankful', 'thanks', '感恩', '感谢', '谢谢'] },
  { mood: 'happy', words: ['happy', 'glad', 'laughed', 'good day', '开心', '高兴', '快乐', '笑'] },
  { mood: 'calm', words: ['calm', 'quiet', 'peaceful', 'slow', '平静', '安静', '慢慢'] },
]

export function inferMood(text: string): MoodId {
  const value = String(text || '').toLowerCase()
  for (const entry of MOOD_KEYWORDS) {
    if (entry.words.some((word) => value.includes(word))) return entry.mood
  }
  return 'neutral'
}

export function buildAnalysis(
  entry: JournalEntry,
  language: Lang,
  overrides: { createdAt?: number; entryUpdatedAt?: number } = {},
): AIAnalysis {
  const dict = DICTS[language]
  const mock = dict.mock
  const mood: MoodId = entry.moodId || inferMood(`${entry.title} ${entry.body}`)
  const topicKey = mock.summaries[mood] ? mood : 'none'
  const title = entry.title || dict.detail.title
  const variant = hash(`${entry.id}|${entry.title}|${entry.body.slice(0, 40)}`) % mock.summaries[topicKey].length
  const summary = mock.summaries[topicKey][variant].replace(/\{title\}/g, title)
  const topics = Array.from(new Set((entry.tags || []).filter(Boolean))).slice(0, 4)
  const refinedBody = entry.body.trim()
  return {
    status: 'completed',
    language,
    summary,
    refinedText: refinedBody ? `${refinedBody}\n\n${mock.refinedClosing}` : mock.refinedClosing,
    suggestedMood: mood,
    topics: topics.length ? topics : [mock.topicFallback],
    keyEvents: [mock.keyEvent.replace(/\{title\}/g, title)],
    reflectionQuestions: mock.questions[topicKey].slice(),
    suggestion: mock.suggestions[topicKey],
    createdAt: overrides.createdAt || Date.now(),
    entryUpdatedAt: overrides.entryUpdatedAt || entry.updatedAt,
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

class MockAIAnalysisService implements AIAnalysisService {
  async analyze(entry: JournalEntry, options: { language: AILanguagePreference; uiLanguage: Lang }): Promise<AIAnalysis> {
    const language = options.language === 'auto'
      ? detectTextLanguage(`${entry.title} ${entry.body}`, options.uiLanguage)
      : options.language
    await wait(600 + (hash(entry.id) % 500))
    return buildAnalysis(entry, language)
  }
}

export const aiService: AIAnalysisService = new MockAIAnalysisService()

import type { Lang } from '../models/types'
import { DICTS } from '../i18n/locales/index'

export interface SpeechRecognitionService {
  transcribe(durationMs: number, language: Lang): Promise<{ text: string; mock: boolean }>
}

class MockSpeechRecognitionService implements SpeechRecognitionService {
  async transcribe(_durationMs: number, language: Lang): Promise<{ text: string; mock: boolean }> {
    await new Promise((resolve) => setTimeout(resolve, 500))
    return { text: DICTS[language].mock.transcript, mock: true }
  }
}

export const speechService: SpeechRecognitionService = new MockSpeechRecognitionService()

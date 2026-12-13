import type { Lang, UserProfile } from '../models/types'
import { KEYS } from './keys'
import { readValue, removeValue, writeValue } from './storage'

export interface AuthenticationService {
  currentUser(): UserProfile | null
  login(language: Lang): UserProfile
  logout(): void
  ensureSession(language: Lang): UserProfile | null
  updateName(name: string): UserProfile | null
  isLoggedOut(): boolean
}

interface Session {
  userId: string
  loginAt: number
}

class MockAuthenticationService implements AuthenticationService {
  currentUser(): UserProfile | null {
    return readValue<UserProfile | null>(KEYS.user, null)
  }

  isLoggedOut(): boolean {
    return readValue<boolean>(KEYS.loggedOut, false)
  }

  private createUser(language: Lang): UserProfile {
    const user: UserProfile = {
      id: 'demo-user',
      name: language === 'zh-CN' ? '小满' : 'Mia',
      createdAt: Date.now(),
    }
    writeValue(KEYS.user, user)
    return user
  }

  login(language: Lang): UserProfile {
    const user = this.currentUser() || this.createUser(language)
    const session: Session = { userId: user.id, loginAt: Date.now() }
    writeValue(KEYS.session, session)
    writeValue(KEYS.loggedOut, false)
    return user
  }

  logout(): void {
    removeValue(KEYS.session)
    writeValue(KEYS.loggedOut, true)
  }

  ensureSession(language: Lang): UserProfile | null {
    if (this.isLoggedOut()) return null
    const session = readValue<Session | null>(KEYS.session, null)
    const user = this.currentUser()
    if (session && user) return user
    return this.login(language)
  }

  updateName(name: string): UserProfile | null {
    const user = this.currentUser()
    if (!user) return null
    const next = { ...user, name: String(name || '').trim().slice(0, 24) || user.name }
    writeValue(KEYS.user, next)
    return next
  }
}

export const authService: AuthenticationService = new MockAuthenticationService()

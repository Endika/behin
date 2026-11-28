import { beforeEach, describe, expect, it } from 'vitest'
import { STORAGE_KEY, readStoredLocale, storeLocale } from '@/locale-storage'

const blocked = {
  getItem: () => {
    throw new Error('blocked')
  },
  setItem: () => {
    throw new Error('blocked')
  },
} as unknown as Storage

beforeEach(() => localStorage.clear())

describe('readStoredLocale', () => {
  it('reads a known locale and ignores anything else', () => {
    localStorage.setItem(STORAGE_KEY, 'eu')
    expect(readStoredLocale(localStorage)).toBe('eu')
    localStorage.setItem(STORAGE_KEY, 'xx')
    expect(readStoredLocale(localStorage)).toBeNull()
  })

  it('treats a storage that throws as empty', () => {
    expect(readStoredLocale(blocked)).toBeNull()
  })
})

describe('storeLocale', () => {
  it('saves the locale under a stable key', () => {
    storeLocale(localStorage, 'gl')
    expect(localStorage.getItem('behin.locale')).toBe('gl')
  })

  it('does not throw when the storage does', () => {
    expect(() => storeLocale(blocked, 'gl')).not.toThrow()
  })
})

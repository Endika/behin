import { isLocale, type Locale } from '@/i18n'

export const STORAGE_KEY = 'behin.locale'

export function readStoredLocale(storage: Storage): Locale | null {
  try {
    const value = storage.getItem(STORAGE_KEY)
    return isLocale(value) ? value : null
  } catch {
    return null
  }
}

export function storeLocale(storage: Storage, locale: Locale): void {
  try {
    storage.setItem(STORAGE_KEY, locale)
  } catch {
    // Storage can be blocked; the choice then lasts only for this visit.
  }
}

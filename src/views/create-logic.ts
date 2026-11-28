import { CapacityError, type TtlSeconds } from '@/api'
import { MAX_NOTE_BYTES, utf8Bytes } from '@/crypto'
import type { MessageKey } from '@/i18n'
import { failureError } from './reveal-flow'

export const TTLS: readonly TtlSeconds[] = [600, 3600, 86400, 604800]
export const DEFAULT_TTL: TtlSeconds = 86400

const COUNTER_FROM = MAX_NOTE_BYTES * 0.8

export type NoteWarning = 'noteTooLong' | 'noteHasNull'

export interface NoteStatus {
  bytes: number
  showCounter: boolean
  over: boolean
  warning: NoteWarning | null
}

export function noteStatus(text: string): NoteStatus {
  const bytes = utf8Bytes(text)
  const over = bytes > MAX_NOTE_BYTES
  return {
    bytes,
    showCounter: bytes > COUNTER_FROM,
    over,
    warning: over ? 'noteTooLong' : text.includes('\0') ? 'noteHasNull' : null,
  }
}

export function canCreate(text: string): boolean {
  return text.trim().length > 0 && noteStatus(text).warning === null
}

export function passwordToUse(open: boolean, password: string): string | undefined {
  return open && password.length > 0 ? password : undefined
}

export function createErrorKey(cause: unknown): MessageKey {
  return cause instanceof CapacityError ? 'errCapacity' : failureError(cause).key
}

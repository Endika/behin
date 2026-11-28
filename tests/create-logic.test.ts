import { describe, expect, it } from 'vitest'
import { CapacityError, NetworkError, RequestError } from '@/api'
import { MAX_NOTE_BYTES } from '@/crypto'
import {
  DEFAULT_TTL,
  TTLS,
  canCreate,
  createErrorKey,
  noteStatus,
  passwordToUse,
} from '@/views/create-logic'

const a = (n: number): string => 'a'.repeat(n)
const COUNTER_FROM = MAX_NOTE_BYTES * 0.8

describe('noteStatus', () => {
  const cases: [string, string, Omit<ReturnType<typeof noteStatus>, 'bytes'>][] = [
    ['empty', '', { showCounter: false, over: false, warning: null }],
    [
      'at the counter threshold',
      a(COUNTER_FROM),
      { showCounter: false, over: false, warning: null },
    ],
    [
      'past the counter threshold',
      a(COUNTER_FROM + 1),
      { showCounter: true, over: false, warning: null },
    ],
    ['at the limit', a(MAX_NOTE_BYTES), { showCounter: true, over: false, warning: null }],
    [
      'past the limit',
      a(MAX_NOTE_BYTES + 1),
      { showCounter: true, over: true, warning: 'noteTooLong' },
    ],
    ['a null character', 'clave\0', { showCounter: false, over: false, warning: 'noteHasNull' }],
    [
      'too long and with a null character',
      a(MAX_NOTE_BYTES) + '\0',
      { showCounter: true, over: true, warning: 'noteTooLong' },
    ],
  ]

  it.each(cases)('%s', (_name, text, expected) => {
    expect(noteStatus(text)).toMatchObject(expected)
  })

  it('counts bytes, not characters', () => {
    expect(noteStatus('ñ€').bytes).toBe(5)
    expect(noteStatus('€'.repeat(MAX_NOTE_BYTES / 3 + 1)).over).toBe(true)
  })
})

describe('canCreate', () => {
  it.each([
    ['empty', '', false],
    ['whitespace only', '  \n\t ', false],
    ['a note', 'x', true],
    ['a note with surrounding spaces', ' x ', true],
    ['a null character', 'x\0', false],
    ['at the limit', a(MAX_NOTE_BYTES), true],
    ['past the limit', a(MAX_NOTE_BYTES + 1), false],
  ])('%s', (_name, text, expected) => {
    expect(canCreate(text)).toBe(expected)
  })
})

describe('passwordToUse', () => {
  it.each([
    ['field open with a password', true, 'hunter2', 'hunter2'],
    ['field open but empty', true, '', undefined],
    ['field closed with a leftover password', false, 'hunter2', undefined],
    ['field closed and empty', false, '', undefined],
  ])('%s', (_name, open, password, expected) => {
    expect(passwordToUse(open, password)).toBe(expected)
  })
})

describe('createErrorKey', () => {
  it.each([
    ['capacity', new CapacityError(), 'errCapacity'],
    ['network', new NetworkError(), 'errNetwork'],
    ['rejected request', new RequestError(400), 'errRequest'],
    ['anything else', new Error('boom'), 'errGeneric'],
  ])('%s', (_name, cause, key) => {
    expect(createErrorKey(cause)).toBe(key)
  })
})

describe('expiry options', () => {
  it('offers ten minutes, an hour, a day and a week, with a day by default', () => {
    expect(TTLS).toEqual([600, 3600, 86400, 604800])
    expect(DEFAULT_TTL).toBe(86400)
  })
})

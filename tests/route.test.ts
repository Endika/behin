import { describe, expect, it } from 'vitest'
import { chooseRoute } from '@/route'

const api = { name: 'api' }

describe('chooseRoute', () => {
  it.each([
    ['framed wins over everything', true, api, '#x', { kind: 'framed' }],
    ['framed without an api', true, null, '', { kind: 'framed' }],
    ['no api', false, null, '#x', { kind: 'unconfigured' }],
    ['a fragment reveals', false, api, '#x', { kind: 'reveal', api }],
    ['no fragment creates', false, api, '', { kind: 'create', api }],
  ])('%s', (_name, framed, given, hash, expected) => {
    expect(chooseRoute(framed, given, hash)).toEqual(expected)
  })
})

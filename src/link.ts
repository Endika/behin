import { fromBase64, toBase64 } from './crypto'
import { UUID } from './uuid'

function encodeKey(key: Uint8Array): string {
  return toBase64(key).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function decodeKey(value: string): Uint8Array | null {
  try {
    const bytes = fromBase64(value.replaceAll('-', '+').replaceAll('_', '/') + '=')
    return bytes.length === 32 ? bytes : null
    // Stryker disable BlockStatement: parseFragment treats undefined and null alike
  } catch {
    return null
  }
  // Stryker restore BlockStatement
}

export function buildLink(base: string, id: string, key: Uint8Array, hasPassword: boolean): string {
  return `${base}#${id}.${encodeKey(key)}${hasPassword ? '.p' : ''}`
}

export function parseFragment(
  hash: string,
): { id: string; key: Uint8Array; hasPassword: boolean } | null {
  const trimmed = hash.trim()
  const parts = (trimmed.startsWith('#') ? trimmed.slice(1) : trimmed).split('.')
  if (parts.length > 3) return null
  // Stryker disable next-line StringLiteral: the defaults only satisfy noUncheckedIndexedAccess; an empty part fails below either way
  const [id = '', keyPart = '', suffix] = parts
  if (!UUID.test(id)) return null
  if (suffix !== undefined && suffix !== 'p') return null
  const key = decodeKey(keyPart)
  if (!key || encodeKey(key) !== keyPart) return null
  return { id, key, hasPassword: suffix === 'p' }
}

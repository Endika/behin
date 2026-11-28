import type { SealedNote } from './crypto'
import { UUID } from './uuid'

export type TtlSeconds = 600 | 3600 | 86400 | 604800

export type OpenResult =
  | { status: 'ok'; ciphertext: string; iv: string }
  | { status: 'wrong'; remaining: number }
  | { status: 'gone' }

export interface NotesApi {
  create(sealed: SealedNote, ttlSeconds: TtlSeconds): Promise<string>
  open(id: string, gate: string, auth: string): Promise<OpenResult>
}

export class NetworkError extends Error {
  constructor(options?: ErrorOptions) {
    // Stryker disable next-line StringLiteral: message and name are not part of the contract; callers use instanceof
    super('Network or server error', options)
    // Stryker disable next-line StringLiteral: see above
    this.name = 'NetworkError'
  }
}

export const CAPACITY_MESSAGE = 'capacity reached'

export class CapacityError extends Error {
  constructor() {
    // Stryker disable next-line StringLiteral: message and name are not part of the contract; callers use instanceof
    super('The service is at capacity')
    // Stryker disable next-line StringLiteral: see above
    this.name = 'CapacityError'
  }
}

export class RequestError extends Error {
  readonly status: number
  constructor(status: number) {
    // Stryker disable next-line StringLiteral: message and name are not part of the contract; callers use instanceof
    super(`Request rejected (${status})`)
    // Stryker disable next-line StringLiteral: see above
    this.name = 'RequestError'
    this.status = status
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  // Stryker disable next-line ConditionalExpression: JSON.parse yields no primitive with properties, so typeof adds nothing beyond the null check
  return typeof value === 'object' && value !== null
}

export function createHttpApi(
  url: string,
  anonKey: string,
  fetchFn: typeof fetch = globalThis.fetch.bind(globalThis),
): NotesApi {
  const base = url.endsWith('/') ? url.slice(0, -1) : url

  async function rpc(name: string, body: Record<string, unknown>): Promise<unknown> {
    let response: Response
    try {
      response = await fetchFn(`${base}/rest/v1/rpc/${name}`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
          'Content-Type': 'application/json',
          'Content-Profile': 'behin',
          'Accept-Profile': 'behin',
        },
        body: JSON.stringify(body),
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        credentials: 'omit',
      })
    } catch (cause) {
      throw new NetworkError({ cause })
    }
    if (response.status >= 500) throw new NetworkError()
    let data: unknown
    try {
      data = await response.json()
    } catch (cause) {
      throw new NetworkError({ cause })
    }
    if (response.status >= 400) {
      if (isRecord(data) && data.message === CAPACITY_MESSAGE) throw new CapacityError()
      throw new RequestError(response.status)
    }
    return data
  }

  return {
    async create(sealed, ttlSeconds) {
      const data = await rpc('create_note', {
        p_ciphertext: sealed.ciphertext,
        p_iv: sealed.iv,
        p_auth_hash: sealed.authHash,
        p_gate_hash: sealed.gateHash,
        p_ttl_seconds: ttlSeconds,
      })
      if (typeof data !== 'string' || !UUID.test(data)) throw new NetworkError()
      return data
    },
    async open(id, gate, auth) {
      const data = await rpc('open_note', { p_id: id, p_gate: gate, p_auth: auth })
      if (!isRecord(data)) throw new NetworkError()
      if (data.status === 'gone') return { status: 'gone' }
      if (data.status === 'wrong' && typeof data.remaining === 'number') {
        return { status: 'wrong', remaining: data.remaining }
      }
      if (
        data.status === 'ok' &&
        typeof data.ciphertext === 'string' &&
        typeof data.iv === 'string'
      ) {
        return { status: 'ok', ciphertext: data.ciphertext, iv: data.iv }
      }
      throw new NetworkError()
    },
  }
}

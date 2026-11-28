export type Route<Api> =
  | { kind: 'framed' }
  | { kind: 'unconfigured' }
  | { kind: 'reveal'; api: Api }
  | { kind: 'create'; api: Api }

export function chooseRoute<Api>(framed: boolean, api: Api | null, hash: string): Route<Api> {
  if (framed) return { kind: 'framed' }
  if (!api) return { kind: 'unconfigured' }
  return hash ? { kind: 'reveal', api } : { kind: 'create', api }
}

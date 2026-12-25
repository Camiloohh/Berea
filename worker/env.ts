import type { Context } from 'hono'
import type { User } from '../shared/types'

export interface Env {
  DB: D1Database
  ASSETS: Fetcher
  LIMITER?: RateLimit
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
  MOD_EMAILS?: string
  DEV_LOGIN?: string
  SITE_URL?: string
}
export type App = { Bindings: Env; Variables: { user: User | null } }
export type Ctx = Context<App>

/** Error con un código que la interfaz traduce al idioma de la persona. */
export class Fail extends Error {
  constructor(public status: 400 | 401 | 403 | 404 | 413 | 429, public code: string) { super(code) }
}
export function need(c: Ctx): User {
  const u = c.get('user')
  if (!u) throw new Fail(401, 'login')
  return u
}
export const int = (x: unknown, or = 0) => { const n = Number(x); return Number.isSafeInteger(n) ? n : or }
export async function json(c: Ctx, max = 100_000): Promise<Record<string, unknown>> {
  const t = await c.req.text()
  if (t.length > max) throw new Fail(413, 'too_long')
  try {
    const v = JSON.parse(t)
    if (v && typeof v === 'object' && !Array.isArray(v)) return v
  } catch { /* cae al error de abajo */ }
  throw new Fail(400, 'invalid')
}
/** Texto limpio y con longitud máxima. */
export function str(x: unknown, max: number, min = 0): string {
  const s = typeof x === 'string' ? x.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim() : ''
  if (s.length < min) throw new Fail(400, 'too_short')
  if (s.length > max) throw new Fail(400, 'too_long')
  return s
}

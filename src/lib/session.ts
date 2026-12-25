import { createSignal } from 'solid-js'
import type { User } from '../../shared/types'
import { errorText } from './i18n'
import { toast } from './toast'

export const [user, setUser] = createSignal<User | null>(null)
export const [ready, setReady] = createSignal(false)
export const [unread, setUnread] = createSignal(0)
export const [modes, setModes] = createSignal({ google: false, dev: false })
export const [askLogin, setAskLogin] = createSignal(false)

export class ApiError extends Error { constructor(public code: string) { super(code) } }

export async function api<T = { ok: 1 }>(path: string, body?: unknown, method = body === undefined ? 'GET' : 'POST'): Promise<T> {
  let res: Response
  try {
    res = await fetch('/api' + path, { method, headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch { throw new ApiError('network') }
  const data = await res.json().catch(() => ({ error: 'server' })) as T & { error?: string }
  if (!res.ok) {
    if (res.status === 401) { setUser(null); setAskLogin(true) }
    throw new ApiError(data.error ?? 'server')
  }
  return data
}
/** Ejecuta una acción de servidor y avisa si falla. Devuelve undefined en caso de error. */
export async function attempt<T>(fn: () => Promise<T>): Promise<T | undefined> {
  try { return await fn() } catch (e) {
    const code = e instanceof ApiError ? e.code : 'server'
    if (code !== 'login') toast(errorText(code))
    if (!(e instanceof ApiError)) console.error(e)
  }
}
/** true si hay sesión; si no, abre la ventana de acceso. Recién cargada la página aún no se sabe: decide el servidor. */
export function needUser(): boolean {
  if (user() || !ready()) return true
  setAskLogin(true)
  return false
}
export async function loadMe() {
  try {
    const r = await api<{ user: User | null; unread?: number; login: { google: boolean; dev: boolean } }>('/me')
    setUser(r.user); setUnread(r.unread ?? 0); setModes(r.login)
  } catch { /* sin conexión se sigue como invitado */ }
  setReady(true)
}

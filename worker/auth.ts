import { Hono } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import type { App, Ctx } from './env'
import { Fail, json, str } from './env'
import type { User } from '../shared/types'
import { LIMITS } from '../shared/types'

const DAYS = 60
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)))
const sha = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))
const https = (c: Ctx) => new URL(c.req.url).protocol === 'https:'
const isLocal = (c: Ctx) => ['localhost', '127.0.0.1', '[::1]'].includes(new URL(c.req.url).hostname)
const safeNext = (s: string | undefined) => (s && /^\/(?![/\\])/.test(s) ? s : '/')

export async function currentUser(c: Ctx): Promise<User | null> {
  const token = getCookie(c, 's')
  if (!token) return null
  const row = await c.env.DB.prepare(
    'SELECT u.id, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.hash = ? AND s.expires > ? AND u.banned = 0',
  ).bind(b64(await sha(token)), Date.now()).first<User>()
  return row ?? null
}

async function openSession(c: Ctx, sub: string, name: string, email?: string) {
  const now = Date.now()
  const mods = (c.env.MOD_EMAILS ?? '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean)
  const role = email && mods.includes(email.toLowerCase()) ? 'mod' : 'user'
  const u = await c.env.DB.prepare(
    `INSERT INTO users (google_sub, name, role, created, seen) VALUES (?1, ?2, ?3, ?4, ?4)
     ON CONFLICT(google_sub) DO UPDATE SET role = excluded.role RETURNING id, banned`,
  ).bind(sub, name.slice(0, LIMITS.name) || 'Hermano/a', role, now).first<{ id: number; banned: number }>()
  if (!u || u.banned) throw new Fail(403, 'banned')
  const token = random()
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND expires < ?').bind(u.id, now),
    c.env.DB.prepare('INSERT INTO sessions (hash, user_id, expires) VALUES (?, ?, ?)').bind(b64(await sha(token)), u.id, now + DAYS * 864e5),
  ])
  setCookie(c, 's', token, { httpOnly: true, secure: https(c), sameSite: 'Lax', path: '/', maxAge: DAYS * 86400 })
}

export const auth = new Hono<App>()

auth.get('/google', async (c) => {
  if (!c.env.GOOGLE_CLIENT_ID) return c.redirect('/?login=unavailable')
  const state = random(), verifier = random()
  setCookie(c, 'o', JSON.stringify([state, verifier, safeNext(c.req.query('next'))]), { httpOnly: true, secure: https(c), sameSite: 'Lax', path: '/api/auth', maxAge: 600 })
  const q = new URLSearchParams({
    client_id: c.env.GOOGLE_CLIENT_ID,
    redirect_uri: new URL('/api/auth/callback', c.req.url).href,
    response_type: 'code', scope: 'openid profile email', state,
    code_challenge: b64(await sha(verifier)), code_challenge_method: 'S256', prompt: 'select_account',
  })
  return c.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + q)
})

auth.get('/callback', async (c) => {
  let saved: string[] = []
  try { saved = JSON.parse(getCookie(c, 'o') ?? '[]') } catch { /* cookie dañada */ }
  deleteCookie(c, 'o', { path: '/api/auth' })
  const [state, verifier, next] = saved
  const code = c.req.query('code')
  if (!state || !verifier || !code || c.req.query('state') !== state) return c.redirect('/?login=failed')
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      code, client_id: c.env.GOOGLE_CLIENT_ID!, client_secret: c.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: new URL('/api/auth/callback', c.req.url).href, grant_type: 'authorization_code', code_verifier: verifier,
    }),
  })
  if (!res.ok) { console.error('google token', res.status); return c.redirect('/?login=failed') }
  // El id_token llega directo de Google por TLS, así que basta validar sus campos (OpenID Core 3.1.3.7).
  const { id_token } = await res.json<{ id_token: string }>()
  const raw = atob(id_token.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/'))
  const p = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, (x) => x.charCodeAt(0)))) as Record<string, any>
  if (p.aud !== c.env.GOOGLE_CLIENT_ID || !/^(https:\/\/)?accounts\.google\.com$/.test(p.iss) || p.exp * 1000 < Date.now()) return c.redirect('/?login=failed')
  await openSession(c, p.sub, p.given_name || p.name || '', p.email_verified ? p.email : undefined)
  return c.redirect(safeNext(next))
})

auth.post('/dev', async (c) => {
  if (c.env.DEV_LOGIN !== '1' || !isLocal(c)) throw new Fail(404, 'not_found')
  const b = await json(c)
  const name = str(b.name, LIMITS.name, 2)
  await openSession(c, 'dev:' + name.toLowerCase(), name)
  if (b.mod) await c.env.DB.prepare("UPDATE users SET role = 'mod' WHERE google_sub = ?").bind('dev:' + name.toLowerCase()).run()
  return c.json({ ok: 1 })
})

auth.post('/logout', async (c) => {
  const token = getCookie(c, 's')
  if (token) await c.env.DB.prepare('DELETE FROM sessions WHERE hash = ?').bind(b64(await sha(token))).run()
  deleteCookie(c, 's', { path: '/' })
  return c.json({ ok: 1 })
})

export const loginModes = (c: Ctx) => ({ google: !!c.env.GOOGLE_CLIENT_ID, dev: c.env.DEV_LOGIN === '1' && isLocal(c) })

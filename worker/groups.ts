// Grupos de estudio privados. Regla única: antes de leer o escribir algo de un grupo se comprueba que la persona es miembro.
// A quien no lo es se le responde «no existe», para no revelar qué grupos hay.
import { Hono } from 'hono'
import { LIMITS, type Group, type GroupPlan, type Member, type Talk } from '../shared/types'
import { isPlan, okOwn, readings, type Own } from '../shared/plans'
import type { App, Ctx } from './env'
import { Fail, int, json, need, str } from './env'

const MAX_GROUPS = 20, MAX_MEMBERS = 200, PAGE = 30, HOUR = 3600_000
export const groups = new Hono<App>()

/** 12 letras y números sin los que se confunden (60 bits): imposible de adivinar. */
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('')

async function member(c: Ctx, lead = false): Promise<{ id: number; uid: number; lead: number }> {
  const u = need(c), id = int(c.req.param('id'))
  const m = await c.env.DB.prepare('SELECT lead FROM members WHERE group_id = ? AND user_id = ?').bind(id, u.id).first<{ lead: number }>()
  if (!m) throw new Fail(404, 'not_found')
  if (lead && !m.lead) throw new Fail(403, 'forbidden')
  return { id, uid: u.id, lead: m.lead }
}
/** Si se va quien lo guiaba, sigue quien lleva más tiempo; si no queda nadie, el grupo se borra. */
export const settle = (c: Ctx, ids: number[]) => [
  c.env.DB.prepare(`UPDATE members SET lead = 1 WHERE group_id IN (SELECT value FROM json_each(?1))
    AND NOT EXISTS (SELECT 1 FROM members x WHERE x.group_id = members.group_id AND x.lead = 1)
    AND user_id = (SELECT y.user_id FROM members y WHERE y.group_id = members.group_id ORDER BY y.joined, y.user_id LIMIT 1)`).bind(JSON.stringify(ids)),
  c.env.DB.prepare('DELETE FROM groups WHERE id IN (SELECT value FROM json_each(?1)) AND NOT EXISTS (SELECT 1 FROM members WHERE group_id = groups.id)').bind(JSON.stringify(ids)),
]
function readPlan(x: unknown): string | null {
  if (x === null) return null
  const p = (x ?? {}) as { p?: unknown; s?: unknown; own?: Own }, id = String(p.p), own = id === 'own' ? p.own : undefined
  if (typeof p.s !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(p.s) || Number.isNaN(Date.parse(p.s)) || !(id === 'own' ? okOwn(own) : isPlan(id))) throw new Fail(400, 'invalid')
  return JSON.stringify({ p: id, s: p.s, ...(own && { own: { f: own.f, t: own.t, d: own.d } }), k: Date.now().toString(36) } satisfies GroupPlan)
}
const plan = (s: string | null): GroupPlan | null => (s ? JSON.parse(s) : null)

groups.get('/', async (c) => {
  const u = need(c)
  const { results } = await c.env.DB.prepare(
    `SELECT g.id, g.name, m.lead, (SELECT COUNT(*) FROM members WHERE group_id = g.id) n,
       (SELECT COUNT(*) FROM talks t WHERE t.group_id = g.id AND t.id > m.seen AND t.user_id <> ?1 AND t.hidden = 0) fresh
     FROM members m JOIN groups g ON g.id = m.group_id WHERE m.user_id = ?1 ORDER BY fresh > 0 DESC, m.joined DESC`,
  ).bind(u.id).all()
  return c.json({ items: results })
})
groups.post('/', async (c) => {
  const u = need(c), b = await json(c), name = str(b.name, LIMITS.group, 2), about = str(b.about, LIMITS.about)
  const mine = await c.env.DB.prepare('SELECT COUNT(*) n FROM members WHERE user_id = ?').bind(u.id).first<{ n: number }>()
  if (mine!.n >= MAX_GROUPS) throw new Fail(400, 'many_groups')
  const code = newCode(), now = Date.now()
  const [g] = await c.env.DB.batch([
    c.env.DB.prepare('INSERT INTO groups (name, about, code, created) VALUES (?, ?, ?, ?) RETURNING id').bind(name, about, code, now),
    c.env.DB.prepare('INSERT INTO members (group_id, user_id, lead, joined) SELECT id, ?, 1, ? FROM groups WHERE code = ?').bind(u.id, now, code),
  ])
  return c.json({ id: (g!.results[0] as { id: number }).id })
})

// ---------- Invitación ----------
const invited = (c: Ctx) => c.env.DB.prepare('SELECT g.id, g.name, g.about, (SELECT COUNT(*) FROM members WHERE group_id = g.id) n, EXISTS (SELECT 1 FROM members WHERE group_id = g.id AND user_id = ?2) mine FROM groups g WHERE g.code = ?1')
  .bind(String(c.req.param('code')).toLowerCase().slice(0, 20), c.get('user')?.id ?? 0).first<{ id: number; name: string; about: string; n: number; mine: 0 | 1 }>()
groups.get('/invite/:code', async (c) => {
  const g = await invited(c)
  if (!g) throw new Fail(404, 'not_found')
  return c.json({ ...g, id: g.mine ? g.id : 0 })
})
groups.post('/invite/:code', async (c) => {
  const u = need(c), g = await invited(c)
  if (!g) throw new Fail(404, 'not_found')
  if (!g.mine) {
    if (g.n >= MAX_MEMBERS) throw new Fail(400, 'full_group')
    const mine = await c.env.DB.prepare('SELECT COUNT(*) n FROM members WHERE user_id = ?').bind(u.id).first<{ n: number }>()
    if (mine!.n >= MAX_GROUPS) throw new Fail(400, 'many_groups')
    await c.env.DB.prepare('INSERT OR IGNORE INTO members (group_id, user_id, joined, seen) VALUES (?, ?, ?, (SELECT COALESCE(MAX(id), 0) FROM talks WHERE group_id = ?1))').bind(g.id, u.id, Date.now()).run()
  }
  return c.json({ id: g.id })
})

// ---------- Un grupo ----------
groups.get('/:id', async (c) => {
  const { id, uid, lead } = await member(c), date = /^\d{4}-\d\d-\d\d$/.test(c.req.query('date') ?? '') ? c.req.query('date') : null
  const [g, m] = await c.env.DB.batch([
    c.env.DB.prepare('SELECT id, name, about, code, plan, created FROM groups WHERE id = ?').bind(id),
    c.env.DB.prepare(`SELECT m.user_id id, w.name, m.lead, json_array_length(m.days) done, 
      EXISTS (SELECT 1 FROM json_each(m.days) WHERE value = CAST(julianday(?2) - julianday((SELECT json_extract(plan, '$.s') FROM groups WHERE id = ?1)) AS INTEGER)) today
      FROM members m JOIN users w ON w.id = m.user_id WHERE m.group_id = ?1 ORDER BY m.lead DESC, m.joined`).bind(id, date),
  ])
  const x = g!.results[0] as Omit<Group, 'plan' | 'members' | 'lead'> & { plan: string | null }
  return c.json({ ...x, plan: plan(x.plan), lead: lead ? 1 : 0, me: uid, members: m!.results as unknown as Member[] })
})
groups.patch('/:id', async (c) => {
  const { id } = await member(c, true), b = await json(c), set: string[] = [], args: unknown[] = []
  if ('name' in b) { set.push('name = ?', 'about = ?'); args.push(str(b.name, LIMITS.group, 2), str(b.about, LIMITS.about)) }
  if (b.code) { set.push('code = ?'); args.push(newCode()) }
  if ('plan' in b) { set.push('plan = ?'); args.push(readPlan(b.plan)) }
  if (!set.length) throw new Fail(400, 'invalid')
  await c.env.DB.batch([
    c.env.DB.prepare(`UPDATE groups SET ${set.join(', ')} WHERE id = ?`).bind(...args, id),
    ...('plan' in b ? [c.env.DB.prepare("UPDATE members SET days = '[]' WHERE group_id = ?").bind(id)] : []),
  ])
  return c.json({ ok: 1 })
})
groups.delete('/:id', async (c) => {
  const { id } = await member(c, true)
  await c.env.DB.prepare('DELETE FROM groups WHERE id = ?').bind(id).run()
  return c.json({ ok: 1 })
})
/** Lo que cada quien lleva leído del plan del grupo. Llega entero cada vez: repetirlo no cambia nada. */
groups.put('/:id/days', async (c) => {
  const { id, uid } = await member(c), b = await json(c)
  const g = await c.env.DB.prepare('SELECT plan FROM groups WHERE id = ?').bind(id).first<{ plan: string | null }>(), p = plan(g!.plan)
  if (!p || p.k !== b.k || !Array.isArray(b.days)) throw new Fail(400, 'invalid')
  const n = readings(p.p, p.own).length, days = [...new Set(b.days.map((x) => int(x, -1)))].filter((x) => x >= 0 && x < n).sort((a, z) => a - z)
  await c.env.DB.prepare('UPDATE members SET days = ? WHERE group_id = ? AND user_id = ?').bind(JSON.stringify(days), id, uid).run()
  return c.json({ ok: 1 })
})
/** Salir, o que quien guía saque a alguien. */
groups.delete('/:id/members/:uid', async (c) => {
  const { id, uid, lead } = await member(c), who = int(c.req.param('uid'))
  if (who !== uid && !lead) throw new Fail(403, 'forbidden')
  await c.env.DB.batch([c.env.DB.prepare('DELETE FROM members WHERE group_id = ? AND user_id = ?').bind(id, who), ...settle(c, [id])])
  return c.json({ ok: 1 })
})
groups.patch('/:id/members/:uid', async (c) => {
  const { id } = await member(c, true), b = await json(c)
  await c.env.DB.batch([c.env.DB.prepare('UPDATE members SET lead = ? WHERE group_id = ? AND user_id = ?').bind(b.lead ? 1 : 0, id, int(c.req.param('uid'))), ...settle(c, [id])])
  return c.json({ ok: 1 })
})

// ---------- Conversación ----------
groups.get('/:id/talks', async (c) => {
  const { id, uid } = await member(c), before = int(c.req.query('before')) || Number.MAX_SAFE_INTEGER
  const COLS = 't.id, t.parent_id, t.user_id, w.name author, t.body, t.created'
  const { results: top } = await c.env.DB.prepare(`SELECT ${COLS} FROM talks t JOIN users w ON w.id = t.user_id WHERE t.group_id = ? AND t.parent_id IS NULL AND t.hidden = 0 AND t.id < ? ORDER BY t.id DESC LIMIT ${PAGE + 1}`).bind(id, before).all<Talk>()
  const more = top.length > PAGE
  if (more) top.pop()
  const { results: replies } = top.length ? await c.env.DB.prepare(`SELECT ${COLS} FROM talks t JOIN users w ON w.id = t.user_id WHERE t.parent_id IN (SELECT value FROM json_each(?)) AND t.hidden = 0 ORDER BY t.id LIMIT 1000`).bind(JSON.stringify(top.map((x) => x.id))).all<Talk>() : { results: [] }
  if (!c.req.query('before')) await c.env.DB.prepare('UPDATE members SET seen = (SELECT COALESCE(MAX(id), 0) FROM talks WHERE group_id = ?1) WHERE group_id = ?1 AND user_id = ?2').bind(id, uid).run()
  return c.json({ items: top, replies, next: more ? top.at(-1)!.id : null })
})
groups.post('/:id/talks', async (c) => {
  const { id, uid } = await member(c), b = await json(c), body = str(b.body, LIMITS.comment, 1)
  const last = await c.env.DB.prepare('SELECT created FROM talks WHERE user_id = ? ORDER BY id DESC LIMIT 1 OFFSET 59').bind(uid).first<{ created: number }>()
  if (last && last.created > Date.now() - HOUR) throw new Fail(429, 'slow_down')
  let parent: number | null = int(b.parent_id) || null
  if (parent) {
    const p = await c.env.DB.prepare('SELECT id, parent_id FROM talks WHERE id = ? AND group_id = ?').bind(parent, id).first<{ id: number; parent_id: number | null }>()
    if (!p) throw new Fail(404, 'not_found')
    parent = p.parent_id ?? p.id
  }
  const r = await c.env.DB.prepare('INSERT INTO talks (group_id, user_id, parent_id, body, created) VALUES (?, ?, ?, ?, ?) RETURNING id, created').bind(id, uid, parent, body, Date.now()).first()
  return c.json({ ...r, parent_id: parent })
})
groups.delete('/:id/talks/:t', async (c) => {
  const { id, uid, lead } = await member(c)
  const r = await c.env.DB.prepare('DELETE FROM talks WHERE id = ? AND group_id = ? AND (user_id = ? OR ?)').bind(int(c.req.param('t')), id, uid, lead).run()
  if (!r.meta.changes) throw new Fail(404, 'not_found')
  return c.json({ ok: 1 })
})

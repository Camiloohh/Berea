import { Hono } from 'hono'
import type { App, Ctx, Env } from './env'
import { groups, settle } from './groups'
import { pages } from './pages'
import { Fail, int, json, need, str } from './env'
import { auth, currentUser, loginModes } from './auth'
import { findRefs, span, uniqueRefs, unvid, vid } from '../shared/refs'
import { book } from '../shared/books'
import { LIMITS, POST_TYPES, TITLED, type Comment, type Link, type Mark, type Post, type PostType, type Pulse } from '../shared/types'

const app = new Hono<App>().basePath('/api')
const HOUR = 3600_000
const HIDE_AT = 3 // denuncias de personas distintas que ocultan un aporte hasta que lo revise un moderador
const KINDS = { post: 'posts', comment: 'comments', link: 'links', talk: 'talks' } as const
type Kind = keyof typeof KINDS

app.onError((e, c) => {
  if (e instanceof Fail) return c.json({ error: e.code }, e.status)
  console.error(e)
  return c.json({ error: 'server' }, 500)
})
app.notFound((c) => c.json({ error: 'not_found' }, 404))

app.use(async (c, next) => {
  c.header('Cache-Control', 'no-store')
  c.header('X-Content-Type-Options', 'nosniff')
  const write = c.req.method !== 'GET'
  // Solo aceptamos escrituras que nazcan en nuestra propia página
  if (write && c.req.header('Origin') !== new URL(c.req.url).origin) throw new Fail(403, 'origin')
  c.set('user', await currentUser(c))
  if (write && c.env.LIMITER) {
    const key = c.get('user')?.id ?? c.req.header('CF-Connecting-IP') ?? 'x'
    if (!(await c.env.LIMITER.limit({ key: String(key) })).success) throw new Fail(429, 'slow_down')
  }
  await next()
})
app.route('/auth', auth)
app.route('/groups', groups)

/** Máximo de `n` filas propias por `ms` en una tabla. */
async function throttle(c: Ctx, table: 'posts' | 'comments' | 'links' | 'reports', uid: number, n: number, ms: number) {
  const order = table === 'reports' ? 'created' : 'id'
  const r = await c.env.DB.prepare(`SELECT created FROM ${table} WHERE user_id = ? ORDER BY ${order} DESC LIMIT 1 OFFSET ?`).bind(uid, n - 1).first<{ created: number }>()
  if (r && r.created > Date.now() - ms) throw new Fail(429, 'slow_down')
}

/** Valida un rango de pasaje que llega del navegador. */
function range(a: unknown, z: unknown): [number, number] {
  const x = int(a), y = int(z)
  const s = unvid(x), e = unvid(y)
  if (s.b < 1 || s.b > 66 || e.b !== s.b || y < x) throw new Fail(400, 'invalid')
  const whole = x === vid(s.b, 0, 0) && y === vid(s.b, 999, 999)
  if (!whole && (s.c < 1 || s.c > book(s.b).ch || e.c !== s.c)) throw new Fail(400, 'invalid')
  return [x, y]
}

// ---------- Cuenta ----------
app.get('/me', async (c) => {
  const u = c.get('user')
  if (!u) return c.json({ user: null, login: loginModes(c) })
  const n = await c.env.DB.prepare(
    `SELECT (SELECT bio FROM users WHERE id = ?1) bio, COUNT(*) n FROM comments x
     WHERE x.id IN (${NOTICE_IDS}) AND x.created > (SELECT seen FROM users WHERE id = ?1)`,
  ).bind(u.id).first<{ n: number; bio: string }>()
  return c.json({ user: { ...u, bio: n?.bio }, unread: n?.n ?? 0, login: loginModes(c) })
})
app.patch('/me', async (c) => {
  const u = need(c), b = await json(c)
  await c.env.DB.prepare('UPDATE users SET name = ?, bio = ? WHERE id = ?').bind(str(b.name, LIMITS.name, 2), str(b.bio, LIMITS.bio), u.id).run()
  return c.json({ ok: 1 })
})
app.delete('/me', async (c) => {
  const u = need(c)
  const { results } = await c.env.DB.prepare('SELECT DISTINCT post_id id FROM comments WHERE user_id = ?').bind(u.id).all<{ id: number }>()
  const { results: mine } = await c.env.DB.prepare('SELECT group_id id FROM members WHERE user_id = ?').bind(u.id).all<{ id: number }>()
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM users WHERE id = ?').bind(u.id),
    ...settle(c, mine.map((r) => r.id)),
    c.env.DB.prepare(`UPDATE posts SET replies = (SELECT COUNT(*) FROM comments x WHERE x.post_id = posts.id AND x.hidden = 0)
      WHERE id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(results.map((r) => r.id))),
  ])
  return c.json({ ok: 1 })
})
app.get('/users/:id', async (c) => {
  const u = await c.env.DB.prepare(
    'SELECT id, name, bio, role, created, (SELECT COUNT(*) FROM posts WHERE user_id = u.id AND hidden = 0) posts FROM users u WHERE id = ? AND banned = 0',
  ).bind(int(c.req.param('id'))).first()
  if (!u) throw new Fail(404, 'not_found')
  return c.json(u)
})

// ---------- Avisos: respuestas a mis aportes o comentarios ----------
const NOTICE_IDS = `SELECT id FROM (
  SELECT x1.id FROM posts p JOIN comments x1 ON x1.post_id = p.id WHERE p.user_id = ?1 AND x1.user_id <> ?1 AND x1.hidden = 0
  UNION SELECT x2.id FROM comments m JOIN comments x2 ON x2.parent_id = m.id WHERE m.user_id = ?1 AND x2.user_id <> ?1 AND x2.hidden = 0
) ORDER BY id DESC LIMIT 40`
app.get('/notices', async (c) => {
  const u = need(c)
  const { results } = await c.env.DB.prepare(
    `SELECT x.id, x.post_id, substr(x.body, 1, 160) body, x.created, x.user_id, w.name author, p.title, p.type, p.a, p.z, p.word,
       x.created > (SELECT seen FROM users WHERE id = ?1) fresh
     FROM comments x JOIN users w ON w.id = x.user_id JOIN posts p ON p.id = x.post_id
     WHERE x.id IN (${NOTICE_IDS}) ORDER BY x.id DESC`,
  ).bind(u.id).all()
  await c.env.DB.prepare('UPDATE users SET seen = ? WHERE id = ?').bind(Date.now(), u.id).run()
  return c.json({ items: results })
})

// ---------- Aportes ----------
const CUT = 420
const COLS = (uid: number, full = false) => `p.id, p.type, p.title, ${full ? 'p.body' : `substr(p.body, 1, ${CUT}) body, length(p.body) > ${CUT} more`}, p.lang, p.a, p.z, p.word, p.strong, p.checked,
  p.amens, p.replies, p.created, p.edited, p.user_id, w.name author,
  EXISTS (SELECT 1 FROM amens m WHERE m.user_id = ${uid} AND m.kind = 'post' AND m.target = p.id) amened,
  EXISTS (SELECT 1 FROM saves s WHERE s.user_id = ${uid} AND s.post_id = p.id) saved`

/** Convierte lo que se escribe en una consulta FTS5 segura: cada palabra entre comillas, con prefijo. */
const fts = (q: string) => (q.match(/[\p{L}\p{N}]+/gu) ?? []).slice(0, 8).map((w) => `"${w}"*`).join(' ')

app.get('/posts', async (c) => {
  const uid = c.get('user')?.id ?? 0
  const q = c.req.query()
  const where = ['p.hidden = 0'], args: unknown[] = []
  let from = 'posts p'
  if (q.type && POST_TYPES.includes(q.type as PostType)) { where.push('p.type = ?'); args.push(q.type) }
  if (q.user) { where.push('p.user_id = ?'); args.push(int(q.user)) }
  if (q.strong) { where.push('p.strong = ?'); args.push(q.strong.slice(0, 8)) }
  if (q.book) {
    const b = int(q.book)
    where.push('p.id IN (SELECT post_id FROM post_refs WHERE a BETWEEN ? AND ?)'); args.push(vid(b, 0, 0), vid(b, 999, 999))
  }
  if (q.q) {
    const m = fts(q.q)
    if (!m) return c.json({ items: [], next: null })
    where.push('p.id IN (SELECT rowid FROM posts_fts WHERE posts_fts MATCH ?)'); args.push(m)
  }
  if (q.saved) { need(c); from = 'saves v JOIN posts p ON p.id = v.post_id'; where.push('v.user_id = ?'); args.push(uid) }
  const top = q.sort === 'top', page = 20
  if (q.cursor) {
    if (top) {
      const [n, id] = q.cursor.split('.').map((x) => int(x))
      where.push('(p.amens, p.id) < (?, ?)'); args.push(n, id)
    } else { where.push('p.id < ?'); args.push(int(q.cursor)) }
  }
  const { results } = await c.env.DB.prepare(
    `SELECT ${COLS(uid)} FROM ${from} JOIN users w ON w.id = p.user_id WHERE ${where.join(' AND ')}
     ORDER BY ${q.strong ? 'p.checked = 1 DESC, p.amens DESC, p.id DESC' : top ? 'p.amens DESC, p.id DESC' : 'p.id DESC'} LIMIT ${page + 1}`,
  ).bind(...args).all<Post>()
  const more = results.length > page
  if (more) results.pop()
  const last = results.at(-1)
  return c.json({ items: results, next: more && last && !q.strong ? (top ? `${last.amens}.${last.id}` : String(last.id)) : null })
})

/** Todo lo que la comunidad ha dicho de un versículo, capítulo o libro. */
app.get('/passage', async (c) => {
  const uid = c.get('user')?.id ?? 0
  const [a, z] = range(c.req.query('a'), c.req.query('z'))
  const { b, c: ch, v } = unvid(a)
  // Los rangos nunca cruzan de libro: acotar por el inicio del capítulo evita recorrer toda la tabla
  const cond = v
    ? 'a BETWEEN ?1 AND ?3 AND z >= ?2 AND a % 1000 > 0'
    : ch ? 'a BETWEEN ?1 AND ?3 AND z >= ?2' : 'a BETWEEN ?1 AND ?3 AND ?2 > 0'
  const lo = vid(b, ch, 0)
  const [posts, links] = await c.env.DB.batch([
    c.env.DB.prepare(
      `SELECT ${COLS(uid)}, r.main, r.wide FROM (SELECT post_id, MAX(main) main, MAX(z - a) wide FROM post_refs WHERE ${cond} GROUP BY post_id) r
       JOIN posts p ON p.id = r.post_id JOIN users w ON w.id = p.user_id WHERE p.hidden = 0
       ORDER BY r.main DESC, ${v ? '' : 'r.wide DESC, '}p.amens DESC, p.id DESC LIMIT 40`,
    ).bind(lo, a, z),
    c.env.DB.prepare(
      `SELECT l.id, l.a1, l.z1, l.a2, l.z2, l.note, l.amens, l.user_id, w.name author,
         EXISTS (SELECT 1 FROM amens m WHERE m.user_id = ?4 AND m.kind = 'link' AND m.target = l.id) amened
       FROM links l JOIN users w ON w.id = l.user_id
       WHERE l.hidden = 0 AND ?5 > 0 AND ((l.a1 BETWEEN ?1 AND ?3 AND l.z1 >= ?2) OR (l.a2 BETWEEN ?1 AND ?3 AND l.z2 >= ?2))
       ORDER BY l.amens DESC, l.id DESC LIMIT 30`,
    ).bind(lo, a, z, uid, v),
  ])
  return c.json({ posts: posts!.results as Post[], links: links!.results as Link[] })
})

/** Cuántos aportes tiene cada versículo de un libro, para marcarlos en la página. */
app.get('/book/:n', async (c) => {
  const b = int(c.req.param('n'))
  if (b < 1 || b > 66) throw new Fail(404, 'not_found')
  const key = new Request(new URL(`/api/book/${b}`, c.req.url).href)
  const cache = (caches as unknown as { default: Cache }).default
  // Quien acaba de publicar pide la versión fresca (?r=) para ver su aporte al momento
  const hit = c.req.query('r') && c.get('user') ? undefined : await cache.match(key)
  if (hit) return new Response(hit.body, hit)
  const { results } = await c.env.DB.prepare(
    `SELECT r.a, r.z, COUNT(*) n FROM post_refs r JOIN posts p ON p.id = r.post_id
     WHERE p.hidden = 0 AND r.a BETWEEN ? AND ? GROUP BY r.a, r.z`,
  ).bind(vid(b, 0, 0), vid(b, 999, 999)).all<{ a: number; z: number; n: number }>()
  const res = c.json(results.map((r) => [r.a, r.z, r.n]))
  res.headers.set('Cache-Control', 'public, max-age=60')
  c.executionCtx.waitUntil(cache.put(key, res.clone()))
  return res
})

/** Lo que se está hablando, a partir de los últimos aportes. Acotado y en caché: cuesta igual con mil que con un millón. */
app.get('/pulse', async (c) => {
  const key = new Request(new URL('/api/pulse', c.req.url).href)
  const cache = (caches as unknown as { default: Cache }).default
  const hit = c.req.query('r') && c.get('user') ? undefined : await cache.match(key)
  if (hit) return new Response(hit.body, hit)
  const [refs, ask] = await c.env.DB.batch([
    c.env.DB.prepare('SELECT post_id, a, z, main FROM post_refs WHERE post_id IN (SELECT id FROM posts WHERE hidden = 0 ORDER BY id DESC LIMIT 300)'),
    c.env.DB.prepare("SELECT p.id, p.title, substr(p.body, 1, 140) body, w.name author FROM posts p JOIN users w ON w.id = p.user_id WHERE p.hidden = 0 AND p.type = 'question' AND p.replies = 0 ORDER BY p.id DESC LIMIT 4"),
  ])
  const books = new Map<number, Set<number>>(), hot = new Map<string, number>()
  for (const r of refs!.results as { post_id: number; a: number; z: number }[]) {
    const { b, c: ch } = unvid(r.a)
    books.set(b, (books.get(b) ?? new Set()).add(r.post_id))
    if (ch) hot.set(`${r.a}.${r.z}`, (hot.get(`${r.a}.${r.z}`) ?? 0) + 1)
  }
  const out: Pulse = {
    books: [...books].map(([b, s]) => [b, s.size]),
    hot: [...hot].sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, n]) => { const [a, z] = k.split('.').map(Number); return [a!, z!, n] }),
    ask: ask!.results as Pulse['ask'],
  }
  const res = c.json(out)
  res.headers.set('Cache-Control', 'public, max-age=120')
  c.executionCtx.waitUntil(cache.put(key, res.clone()))
  return res
})

app.get('/posts/:id', async (c) => {
  const u = c.get('user'), uid = u?.id ?? 0, id = int(c.req.param('id'))
  const [p, x] = await c.env.DB.batch([
    c.env.DB.prepare(`SELECT ${COLS(uid, true)}, p.hidden FROM posts p JOIN users w ON w.id = p.user_id WHERE p.id = ?`).bind(id),
    c.env.DB.prepare(
      `SELECT x.id, x.post_id, x.parent_id, x.user_id, w.name author, x.body, x.amens, x.created,
         EXISTS (SELECT 1 FROM amens m WHERE m.user_id = ? AND m.kind = 'comment' AND m.target = x.id) amened
       FROM comments x JOIN users w ON w.id = x.user_id WHERE x.post_id = ? AND x.hidden = 0 ORDER BY x.id LIMIT 500`,
    ).bind(uid, id),
  ])
  const post = p!.results[0] as Post | undefined
  if (!post || (post.hidden && u?.id !== post.user_id && u?.role !== 'mod')) throw new Fail(404, 'not_found')
  return c.json({ post, comments: x!.results as Comment[] })
})

function readPost(b: Record<string, unknown>) {
  const type = b.type as PostType
  if (!POST_TYPES.includes(type)) throw new Fail(400, 'invalid')
  const short = !TITLED.includes(type)
  const title = str(b.title, LIMITS.title, short ? 0 : 3)
  const body = str(b.body, LIMITS.body, short ? 2 : 10)
  const word = type === 'word' ? str(b.word, LIMITS.word, 2) : null
  const strong = type === 'word' && /^[HG]\d{1,4}$/.test(String(b.strong)) ? String(b.strong) : null
  const main = b.a ? range(b.a, b.z) : null
  if (type === 'comment' && !main) throw new Fail(400, 'need_passage')
  const refs = new Map<string, [number, number, number]>()
  if (main) refs.set(main.join(), [...main, 1])
  for (const r of uniqueRefs(findRefs(`${title}\n${body}`).map((f) => f.ref)).slice(0, 80)) {
    const s = span(r)
    if (!refs.has(s.join())) refs.set(s.join(), [...s, 0])
  }
  return { type, title, body, word, strong, main, lang: b.lang === 'en' ? 'en' : 'es', refs: [...refs.values()] }
}
const insertRefs = (c: Ctx, id: string | number, refs: [number, number, number][]) => c.env.DB.prepare(
  `INSERT INTO post_refs (post_id, a, z, main) SELECT ${id}, json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]') FROM json_each(?)`,
).bind(JSON.stringify(refs))

app.post('/posts', async (c) => {
  const u = need(c), p = readPost(await json(c))
  await throttle(c, 'posts', u.id, 12, HOUR)
  const r = await c.env.DB.prepare(
    'INSERT INTO posts (user_id, type, title, body, lang, a, z, word, strong, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id',
  ).bind(u.id, p.type, p.title, p.body, p.lang, p.main?.[0] ?? null, p.main?.[1] ?? null, p.word, p.strong, Date.now()).first<{ id: number }>()
  if (p.refs.length) await insertRefs(c, r!.id, p.refs).run()
  return c.json({ id: r!.id })
})
app.put('/posts/:id', async (c) => {
  const u = need(c), id = int(c.req.param('id')), p = readPost(await json(c))
  const r = await c.env.DB.prepare(
    'UPDATE posts SET type = ?, title = ?, body = ?, a = ?, z = ?, word = ?, strong = ?, edited = ?, checked = 0 WHERE id = ? AND user_id = ?', // lo editado se vuelve a verificar
  ).bind(p.type, p.title, p.body, p.main?.[0] ?? null, p.main?.[1] ?? null, p.word, p.strong, Date.now(), id, u.id).run()
  if (!r.meta.changes) throw new Fail(404, 'not_found')
  await c.env.DB.batch([c.env.DB.prepare('DELETE FROM post_refs WHERE post_id = ?').bind(id), ...(p.refs.length ? [insertRefs(c, id, p.refs)] : [])])
  return c.json({ id })
})
app.delete('/posts/:id', async (c) => {
  const u = need(c)
  const r = await c.env.DB.prepare('DELETE FROM posts WHERE id = ? AND (user_id = ? OR ?)').bind(int(c.req.param('id')), u.id, u.role === 'mod' ? 1 : 0).run()
  if (!r.meta.changes) throw new Fail(404, 'not_found')
  return c.json({ ok: 1 })
})

// ---------- Comentarios ----------
const recount = (c: Ctx, post: number) => c.env.DB.prepare(
  'UPDATE posts SET replies = (SELECT COUNT(*) FROM comments WHERE post_id = ?1 AND hidden = 0) WHERE id = ?1',
).bind(post)
app.post('/posts/:id/comments', async (c) => {
  const u = need(c), post = int(c.req.param('id')), b = await json(c)
  const body = str(b.body, LIMITS.comment, 1)
  await throttle(c, 'comments', u.id, 40, HOUR)
  let parent: number | null = int(b.parent_id) || null
  if (parent) {
    // Un solo nivel de respuestas: las conversaciones se leen mejor
    const p = await c.env.DB.prepare('SELECT id, parent_id FROM comments WHERE id = ? AND post_id = ?').bind(parent, post).first<{ id: number; parent_id: number | null }>()
    if (!p) throw new Fail(404, 'not_found')
    parent = p.parent_id ?? p.id
  }
  const r = await c.env.DB.prepare(
    'INSERT INTO comments (post_id, parent_id, user_id, body, created) SELECT id, ?, ?, ?, ? FROM posts WHERE id = ? AND hidden = 0 RETURNING id',
  ).bind(parent, u.id, body, Date.now(), post).first<{ id: number }>()
  if (!r) throw new Fail(404, 'not_found')
  await recount(c, post).run()
  return c.json({ id: r.id, parent_id: parent })
})
app.delete('/comments/:id', async (c) => {
  const u = need(c)
  const r = await c.env.DB.prepare('DELETE FROM comments WHERE id = ? AND (user_id = ? OR ?) RETURNING post_id').bind(int(c.req.param('id')), u.id, u.role === 'mod' ? 1 : 0).first<{ post_id: number }>()
  if (!r) throw new Fail(404, 'not_found')
  await recount(c, r.post_id).run()
  return c.json({ ok: 1 })
})

// ---------- Amén, guardar, denunciar ----------
app.post('/amen', async (c) => {
  const u = need(c), b = await json(c), kind = b.kind as Kind, id = int(b.target)
  if (!Object.hasOwn(KINDS, kind) || kind === 'talk') throw new Fail(400, 'invalid')
  const table = KINDS[kind]
  const r = b.on
    ? await c.env.DB.prepare(`INSERT OR IGNORE INTO amens (user_id, kind, target) SELECT ?, ?, id FROM ${table} WHERE id = ?`).bind(u.id, kind, id).run()
    : await c.env.DB.prepare('DELETE FROM amens WHERE user_id = ? AND kind = ? AND target = ?').bind(u.id, kind, id).run()
  if (r.meta.changes) await c.env.DB.prepare(`UPDATE ${table} SET amens = max(0, amens + ?) WHERE id = ?`).bind(b.on ? 1 : -1, id).run()
  return c.json({ ok: 1 })
})
app.post('/save', async (c) => {
  const u = need(c), b = await json(c), id = int(b.id)
  await (b.on
    ? c.env.DB.prepare('INSERT OR IGNORE INTO saves (user_id, post_id, created) SELECT ?, id, ? FROM posts WHERE id = ?').bind(u.id, Date.now(), id)
    : c.env.DB.prepare('DELETE FROM saves WHERE user_id = ? AND post_id = ?').bind(u.id, id)).run()
  return c.json({ ok: 1 })
})
app.post('/report', async (c) => {
  const u = need(c), b = await json(c), kind = b.kind as Kind, id = int(b.target)
  if (!Object.hasOwn(KINDS, kind)) throw new Fail(400, 'invalid')
  await throttle(c, 'reports', u.id, 20, 24 * HOUR)
  // Lo de un grupo privado solo lo puede denunciar quien está en él
  if (kind === 'talk' && !(await c.env.DB.prepare('SELECT 1 FROM talks t JOIN members m ON m.group_id = t.group_id AND m.user_id = ? WHERE t.id = ?').bind(u.id, id).first())) throw new Fail(404, 'not_found')
  const table = KINDS[kind]
  const r = await c.env.DB.prepare(`INSERT OR IGNORE INTO reports (user_id, kind, target, reason, created) SELECT ?, ?, id, ?, ? FROM ${table} WHERE id = ?`)
    .bind(u.id, kind, str(b.reason, 300), Date.now(), id).run()
  if (r.meta.changes) await c.env.DB.prepare(`UPDATE ${table} SET reports = reports + 1, hidden = CASE WHEN reports + 1 >= ${HIDE_AT} THEN 1 ELSE hidden END WHERE id = ?`).bind(id).run()
  return c.json({ ok: 1 })
})

// ---------- Conexiones entre pasajes ----------
app.post('/links', async (c) => {
  const u = need(c), b = await json(c)
  const [a1, z1] = range(b.a1, b.z1), [a2, z2] = range(b.a2, b.z2)
  if (a1 === a2 || !(a1 % 1000) || !(a2 % 1000)) throw new Fail(400, 'invalid')
  await throttle(c, 'links', u.id, 60, HOUR)
  const r = await c.env.DB.prepare(
    `INSERT INTO links (user_id, a1, z1, a2, z2, note, created) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, a1, a2) DO UPDATE SET z1 = excluded.z1, z2 = excluded.z2, note = excluded.note RETURNING id`,
  ).bind(u.id, a1, z1, a2, z2, str(b.note, LIMITS.note), Date.now()).first<{ id: number }>()
  return c.json({ id: r!.id })
})
app.delete('/links/:id', async (c) => {
  const u = need(c)
  await c.env.DB.prepare('DELETE FROM links WHERE id = ? AND (user_id = ? OR ?)').bind(int(c.req.param('id')), u.id, u.role === 'mod' ? 1 : 0).run()
  return c.json({ ok: 1 })
})

// ---------- Sincronización del estudio personal ----------
app.post('/sync', async (c) => {
  const u = need(c), b = await json(c, 1_500_000)
  const now = Date.now(), since = int(b.since)
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 200) as Mark[]
  const clean = items.filter((m) => typeof m?.id === 'string' && /^[a-z]+:[\w.-]{1,60}$/.test(m.id) && (m.data === null || (typeof m.data === 'string' && m.data.length <= LIMITS.mark)))
    .map((m) => [m.id, m.data, Math.min(int(m.updated), now + 300_000)])
  if (clean.length) {
    await c.env.DB.prepare(
      `INSERT INTO marks (user_id, id, data, updated, synced)
       SELECT ?1, json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]'), ?2 FROM json_each(?3) WHERE true
       ON CONFLICT(user_id, id) DO UPDATE SET data = excluded.data, updated = excluded.updated, synced = excluded.synced WHERE excluded.updated > marks.updated`,
    ).bind(u.id, now, JSON.stringify(clean)).run()
  }
  const { results } = await c.env.DB.prepare('SELECT id, data, updated, synced FROM marks WHERE user_id = ? AND synced >= ? ORDER BY synced LIMIT 1000')
    .bind(u.id, since).all<Mark & { synced: number }>()
  const more = results.length === 1000
  return c.json({ items: results.map(({ synced, ...m }) => m), since: more ? results.at(-1)!.synced : now, more })
})

// ---------- Moderación ----------
const mod = (c: Ctx) => { const u = need(c); if (u.role !== 'mod') throw new Fail(403, 'forbidden'); return u }
app.get('/mod', async (c) => {
  mod(c)
  const part = (k: Kind, text: string, post: string) =>
    `SELECT '${k}' kind, t.id, ${text} body, ${post} post_id, t.reports, t.hidden, t.user_id, w.name author, t.created,
     (SELECT group_concat(reason, ' · ') FROM reports r WHERE r.kind = '${k}' AND r.target = t.id AND reason <> '') reasons
     FROM ${KINDS[k]} t JOIN users w ON w.id = t.user_id WHERE t.reports > 0`
  const words = await c.env.DB.prepare(
    `SELECT p.id, p.word, p.strong, p.title, substr(p.body, 1, 1500) body, p.user_id, w.name author, p.created FROM posts p JOIN users w ON w.id = p.user_id
     WHERE p.type = 'word' AND p.checked = 0 AND p.hidden = 0 ORDER BY p.id LIMIT 50`,
  ).all()
  const { results } = await c.env.DB.prepare(
    `${part('post', "t.title || char(10) || substr(t.body, 1, 600)", 't.id')} UNION ALL ${part('comment', 't.body', 't.post_id')} UNION ALL ${part('link', 't.note', 'NULL')} UNION ALL ${part('talk', 't.body', 'NULL')} ORDER BY hidden DESC, reports DESC LIMIT 100`,
  ).all()
  return c.json({ items: results, words: words.results })
})
app.post('/mod', async (c) => {
  mod(c)
  const b = await json(c), kind = b.kind as Kind, id = int(b.target)
  if (!Object.hasOwn(KINDS, kind)) throw new Fail(400, 'invalid')
  const table = KINDS[kind], db = c.env.DB
  const row = await db.prepare(`SELECT user_id${kind === 'comment' ? ', post_id' : ''} FROM ${table} WHERE id = ?`).bind(id).first<{ user_id: number; post_id?: number }>()
  if (!row) throw new Fail(404, 'not_found')
  if (b.action === 'keep') await db.prepare(`UPDATE ${table} SET hidden = 0, reports = 0 WHERE id = ?`).bind(id).run()
  else if ((b.action === 'check' || b.action === 'uncheck') && kind === 'post') await db.prepare("UPDATE posts SET checked = ? WHERE id = ? AND type = 'word'").bind(b.action === 'check' ? 1 : -1, id).run()
  else if (b.action === 'remove') await db.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run()
  else if (b.action === 'ban') {
    const { results: mine } = await db.prepare('SELECT group_id id FROM members WHERE user_id = ?').bind(row.user_id).all<{ id: number }>()
    await db.batch([
      db.prepare('DELETE FROM members WHERE user_id = ?').bind(row.user_id), ...settle(c, mine.map((r) => r.id)),
      db.prepare('UPDATE users SET banned = 1 WHERE id = ?').bind(row.user_id),
      db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(row.user_id),
      ...Object.values(KINDS).map((t) => db.prepare(`UPDATE ${t} SET hidden = 1, reports = 0 WHERE user_id = ?`).bind(row.user_id)),
    ])
  } else throw new Fail(400, 'invalid')
  if (row.post_id) await recount(c, row.post_id).run()
  return c.json({ ok: 1 })
})

export default {
  async fetch(req, env, ctx) { return (await pages(req, env, ctx)) ?? app.fetch(req, env, ctx) },
} satisfies ExportedHandler<Env>

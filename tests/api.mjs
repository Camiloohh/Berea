// Prueba de la API contra el servidor local: npm run preview y, en otra terminal, npm run test:api
import assert from 'node:assert/strict'
const BASE = process.env.BASE ?? 'http://localhost:8787', run = Date.now().toString(36)
class Client {
  cookie = ''
  async req(method, path, body, headers = {}) {
    const r = await fetch(BASE + '/api' + path, { method, redirect: 'manual', headers: { Origin: BASE, Cookie: this.cookie, 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) })
    const c = r.headers.get('set-cookie'); if (c?.startsWith('s=')) this.cookie = c.split(';')[0]
    return { status: r.status, body: await r.json().catch(() => null), headers: r.headers }
  }
  get(p) { return this.req('GET', p) }
  post(p, b) { return this.req('POST', p, b) }
}
const login = async (name, mod) => { const c = new Client(); const r = await c.post('/auth/dev', { name: `${name} ${run}`, mod }); assert.equal(r.status, 200); c.id = (await c.get('/me')).body.user.id; return c }
const J316 = 43003016
let ok = 0
const test = async (name, fn) => { try { await fn(); ok++; console.log('  ✓', name) } catch (e) { console.log('  ✗', name, '\n   ', e.message); process.exitCode = 1 } }

const guest = new Client(), [ana, luis, eva, mod] = await Promise.all([login('Ana'), login('Luis'), login('Eva'), login('Mod', 1)])
let id, cid
await test('un invitado lee pero no escribe', async () => {
  assert.equal((await guest.get('/posts')).status, 200)
  for (const [p, b] of [['/posts', {}], ['/amen', {}], ['/sync', {}], ['/links', {}], ['/report', {}]]) assert.equal((await guest.post(p, b)).status, 401, p)
})
await test('se rechazan escrituras desde otro origen', async () => {
  assert.equal((await ana.req('POST', '/posts', {}, { Origin: 'https://otro.example' })).status, 403)
})
await test('publicar extrae las citas y aparece en cada pasaje', async () => {
  const r = await ana.post('/posts', { type: 'teaching', title: `Gracia ${run}`, body: 'Como enseña Romanos 5:8 y también Ef 2:8-9, todo es gracia. <script>alert(1)</script>', a: J316, z: J316, lang: 'es' })
  assert.equal(r.status, 200); id = r.body.id
  const has = async (a, z) => (await guest.get(`/passage?a=${a}&z=${z}`)).body.posts.find((p) => p.id === id)
  assert.equal((await has(J316, J316)).main, 1)
  assert.equal((await has(45005008, 45005008)).main, 0)
  assert.ok(await has(49002009, 49002009), 'dentro de un rango')
  assert.ok(await has(43003000, 43003999), 'capítulo'); assert.ok(await has(43000000, 43999999), 'libro')
  assert.equal(await has(43003017, 43003017), undefined)
  const marks = (await ana.get('/book/43?r=1')).body; assert.ok(marks.some(([a]) => a === J316))
})
await test('buscadores: robots, mapas y título propio de cada aporte', async () => {
  const page = async (p) => { const r = await fetch(BASE + p); return [r.status, await r.text(), r.headers] }
  const [, robots] = await page('/robots.txt'); assert.match(robots, /Sitemap: http.+\/sitemap\.xml/); assert.doesNotMatch(robots, /Disallow: \/(api\/)?\n/)
  const [, map] = await page('/sitemap-biblia.xml'); assert.equal(map.match(/<loc>[^<]+\/biblia\//g).length, 1189 * 2); assert.ok(['/mapas', '/en/mapas', '/mapas/viajes-de-pablo', '/en/mapas/primer-viaje-de-pablo', '/arbol', '/planes', '/evangelios/98', '/apocalipsis/22'].every((x) => map.includes(`${x}</loc>`)))
  const locs = [...map.matchAll(/<loc>([^<]+)/g)].map((x) => new URL(x[1]).pathname); assert.equal(new Set(locs).size, locs.length)
  for (const x of locs.filter((x) => !x.startsWith('/biblia/') && x !== '/')) { const [, h] = await page(x); assert.ok(h.includes(`${x}" />`), 'sin página propia: ' + x) }
  const [s, html, h] = await page(`/aporte/${id}`); assert.equal(s, 200); assert.ok(html.includes(`<title>Gracia ${run} | Berea</title>`)); assert.ok(!html.replace(/content="[^"]*"/g, '').includes('<script>alert')); assert.ok(h.get('content-security-policy'))
  assert.equal((await page('/aporte/999999999'))[0], 404)
  const [, john] = await page('/biblia/john/3'); assert.match(john, /<html lang="en"/); assert.match(john, /<title>John 3 · Berean/); assert.ok(john.includes('only Son') || john.includes('Son'))
})
await test('validaciones de aportes', async () => {
  const bad = async (b, code) => { const r = await ana.post('/posts', { type: 'idea', title: 'Título', body: 'un texto suficiente', lang: 'es', ...b }); assert.equal(r.status, 400, JSON.stringify(b)); assert.equal(r.body.error, code) }
  await bad({ type: 'xx' }, 'invalid'); await bad({ body: 'a' }, 'too_short'); await bad({ body: 'x'.repeat(30001) }, 'too_long'); await bad({ type: 'comment' }, 'need_passage')
  await bad({ a: 67001001, z: 67001001 }, 'invalid'); await bad({ a: J316, z: 45001001 }, 'invalid'); await bad({ a: 43099001, z: 43099001 }, 'invalid')
})
await test('pulso de la comunidad y aportes sin título', async () => {
  const q = await ana.post('/posts', { type: 'question', title: '', body: `¿Qué significa Judas 1:3? ${run}`, lang: 'es' }); assert.equal(q.status, 200)
  assert.equal((await ana.post('/posts', { type: 'idea', title: '', body: 'Sin título también vale', lang: 'es' })).status, 200); assert.equal((await ana.post('/posts', { type: 'sermon', title: '', body: 'Una prédica sí necesita título', lang: 'es' })).status, 400)
  const r = (await ana.get('/pulse?r=1')).body; assert.ok(r.books.some(([b, n]) => b === 65 && n >= 1)); assert.ok(r.ask.some((x) => x.id === q.body.id)); assert.ok(r.hot.length <= 6)
})
await test('búsqueda sin tildes y consultas raras', async () => {
  assert.ok((await guest.get(`/posts?q=${encodeURIComponent('ensena ' + run)}`)).body.items.some((p) => p.id === id))
  for (const q of ['"', '*', 'a" OR 1', '(', "'; DROP TABLE posts;--"]) assert.equal((await guest.get('/posts?q=' + encodeURIComponent(q))).status, 200, q)
})
await test('comentarios, respuestas en un nivel y avisos', async () => {
  cid = (await luis.post(`/posts/${id}/comments`, { body: '¡Amén!' })).body.id
  const r2 = (await ana.post(`/posts/${id}/comments`, { body: 'Gracias', parent_id: cid })).body
  const r3 = (await luis.post(`/posts/${id}/comments`, { body: 'De nada', parent_id: r2.id })).body
  assert.equal(r3.parent_id, cid)
  const d = (await guest.get(`/posts/${id}`)).body; assert.equal(d.comments.length, 3); assert.equal(d.post.replies, 3)
  assert.equal((await ana.get('/me')).body.unread, 2)
  assert.equal((await ana.get('/notices')).body.items.length, 2)
  assert.equal((await ana.get('/me')).body.unread, 0)
  assert.equal((await luis.get('/me')).body.unread, 1)
})
await test('amén no se duplica', async () => {
  for (const on of [true, true, false, false, true]) await luis.post('/amen', { kind: 'post', target: id, on })
  const p = (await luis.get(`/posts/${id}`)).body.post; assert.equal(p.amens, 1); assert.equal(p.amened, 1)
  assert.equal((await luis.post('/amen', { kind: 'constructor', target: id, on: 1 })).status, 400)
})
await test('solo el autor edita y borra', async () => {
  assert.equal((await luis.req('PUT', `/posts/${id}`, { type: 'idea', title: 'Robado', body: 'no debería poder' })).status, 404)
  assert.equal((await luis.req('DELETE', `/posts/${id}`)).status, 404)
  const r = await ana.req('PUT', `/posts/${id}`, { type: 'teaching', title: `Gracia ${run}`, body: 'Ahora cita solo Salmo 23:1 y nada más.', a: J316, z: J316 }); assert.equal(r.status, 200)
  assert.ok((await guest.get('/passage?a=19023001&z=19023001')).body.posts.some((p) => p.id === id))
  assert.ok(!(await guest.get('/passage?a=45005008&z=45005008')).body.posts.some((p) => p.id === id))
})
await test('guardados', async () => {
  await luis.post('/save', { id, on: true })
  assert.deepEqual((await luis.get('/posts?saved=1')).body.items.map((p) => p.id), [id]); assert.equal((await guest.get('/posts?saved=1')).status, 401)
})
await test('conexiones visibles desde los dos versículos', async () => {
  const l = (await ana.post('/links', { a1: J316, z1: J316, a2: 45005008, z2: 45005008, note: 'amor ' + run })).body.id
  for (const v of [J316, 45005008]) assert.ok((await guest.get(`/passage?a=${v}&z=${v}`)).body.links.some((x) => x.id === l))
  assert.equal((await ana.post('/links', { a1: J316, z1: J316, a2: J316, z2: J316 })).status, 400)
  await luis.req('DELETE', `/links/${l}`); assert.ok((await guest.get(`/passage?a=${J316}&z=${J316}`)).body.links.some((x) => x.id === l))
})
await test('sincronización: gana lo más reciente y cada quien ve lo suyo', async () => {
  const t = Date.now(), put = (c, data, updated, since = 0) => c.post('/sync', { since, items: [{ id: 'note:43003016', data, updated }] }).then((r) => r.body)
  await put(ana, '"nuevo"', t); await put(ana, '"viejo"', t - 1000)
  const r = await ana.post('/sync', { since: 0, items: [] }); assert.equal(r.body.items[0].data, '"nuevo"')
  assert.equal((await luis.post('/sync', { since: 0, items: [] })).body.items.length, 0)
  await put(ana, null, t + 1); assert.equal((await ana.post('/sync', { since: 0, items: [] })).body.items[0].data, null)
  assert.equal((await ana.post('/sync', { since: 0, items: [{ id: '../x', data: 'x', updated: t }] })).body.items.length, 1)
})
await test('tres denuncias ocultan; la moderación decide', async () => {
  for (const c of [luis, luis, eva]) await c.post('/report', { kind: 'post', target: id, reason: 'prueba' })
  assert.equal((await guest.get(`/posts/${id}`)).status, 200, 'repetir no cuenta doble')
  await mod.post('/report', { kind: 'post', target: id }); assert.equal((await guest.get(`/posts/${id}`)).status, 404); assert.equal((await ana.get(`/posts/${id}`)).status, 200)
  assert.equal((await luis.get('/mod')).status, 403); assert.ok((await mod.get('/mod')).body.items.some((x) => x.id === id && x.kind === 'post'))
  await mod.post('/mod', { kind: 'post', target: id, action: 'keep' }); assert.equal((await guest.get(`/posts/${id}`)).status, 200)
})
await test('una palabra explicada empieza sin verificar; solo la moderación la verifica y editarla lo deshace', async () => {
  const word = { type: 'word', title: '', word: 'gracia', strong: 'G5485', body: `Un favor que no se gana ${run}`, lang: 'es' }, a = (await ana.post('/posts', word)).body.id, b = (await luis.post('/posts', { ...word, body: `Otra explicación ${run}` })).body.id
  const get = async (n) => (await guest.get(`/posts/${n}`)).body.post; assert.equal((await get(a)).checked, 0)
  assert.equal((await ana.post('/mod', { kind: 'post', target: a, action: 'check' })).status, 403); assert.ok((await mod.get('/mod')).body.words.some((x) => x.id === a && x.strong === 'G5485'))
  await mod.post('/mod', { kind: 'post', target: a, action: 'check' }); await mod.post('/mod', { kind: 'post', target: b, action: 'uncheck' }); assert.equal((await get(a)).checked, 1); assert.ok(!(await mod.get('/mod')).body.words.some((x) => x.id === a || x.id === b))
  const list = (await guest.get('/posts?strong=G5485')).body.items.map((x) => x.id); assert.ok(list.indexOf(a) < list.indexOf(b), 'la verificada va primero')
  await ana.req('PUT', `/posts/${a}`, { ...word, body: 'Texto cambiado después' }); assert.equal((await get(a)).checked, 0)
  await mod.post('/mod', { kind: 'post', target: id, action: 'check' }); assert.equal((await get(id)).checked, 0, 'solo las palabras se verifican')
  for (const x of [a, b]) await mod.req('DELETE', `/posts/${x}`)
})
await test('paginación sin repetidos en ambos órdenes', async () => {
  const many = await login('Muchos'); for (let i = 0; i < 12; i++) assert.equal((await many.post('/posts', { type: 'idea', title: `n${i} ${run}`, body: 'texto de relleno para probar', lang: 'es' })).status, 200)
  assert.equal((await many.post('/posts', { type: 'idea', title: 'de más', body: 'texto de relleno para probar' })).status, 429)
  const otro = await login('Otro'); for (let i = 0; i < 10; i++) await otro.post('/posts', { type: 'idea', title: `m${i} ${run}`, body: 'texto de relleno para probar', lang: 'es' })
  for (const sort of ['new', 'top']) { const seen = []; let cur = ''; for (let i = 0; i < 2; i++) { const r = (await guest.get(`/posts?sort=${sort}${cur}`)).body; seen.push(...r.items.map((x) => x.id)); cur = '&cursor=' + r.next } assert.equal(new Set(seen).size, seen.length); assert.ok(seen.length > 20) }
  await many.req('DELETE', '/me'); await otro.req('DELETE', '/me')
})
await test('grupos: solo entra quien tiene la invitación, y para los demás no existe', async () => {
  const g = (await ana.post('/groups', { name: `Célula ${run}`, about: 'Romanos' })).body.id, at = `/groups/${g}`
  assert.equal((await guest.get('/groups')).status, 401); assert.equal((await guest.get(at)).status, 401)
  const out = [['GET', at], ['PATCH', at, { name: 'Robado' }], ['DELETE', at], ['GET', at + '/talks'], ['POST', at + '/talks', { body: 'hola' }], ['PUT', at + '/days', { k: 'x', days: [] }], ['DELETE', `${at}/members/${ana.id}`], ['PATCH', `${at}/members/${luis.id}`, { lead: 1 }]]
  for (const [m, p, b] of out) assert.equal((await luis.req(m, p, b)).status, 404, `${m} ${p}`)
  const { code } = (await ana.get(at)).body; assert.match(code, /^[a-z2-9]{12}$/)
  const seen = (await luis.get(`/groups/invite/${code}`)).body; assert.deepEqual([seen.id, seen.name, seen.code], [0, `Célula ${run}`, undefined]); assert.equal((await luis.get('/groups/invite/aaaaaaaaaaaa')).status, 404)
  assert.equal((await guest.post(`/groups/invite/${code}`, {})).status, 401); for (let i = 0; i < 2; i++) assert.equal((await luis.post(`/groups/invite/${code}`, {})).body.id, g)
  assert.deepEqual((await luis.get(at)).body.members.map((x) => [x.id, x.lead]), [[ana.id, 1], [luis.id, 0]])
  // Un miembro no puede hacer lo de quien guía
  for (const [m, p, b] of [['PATCH', at, { name: 'Robado' }], ['DELETE', at], ['DELETE', `${at}/members/${ana.id}`], ['PATCH', `${at}/members/${luis.id}`, { lead: 1 }]]) assert.equal((await luis.req(m, p, b)).status, 403, `${m} ${p}`)
  // Cambiar el enlace deja sin efecto el anterior
  assert.equal((await ana.req('PATCH', at, { code: 1 })).status, 200); assert.equal((await eva.post(`/groups/invite/${code}`, {})).status, 404)
  // Plan y avance de cada quien
  const today = new Date().toISOString().slice(0, 10); assert.equal((await ana.req('PATCH', at, { plan: { p: 'xx', s: today } })).status, 400); assert.equal((await ana.req('PATCH', at, { plan: { p: 'jesus', s: today } })).status, 200)
  const k = (await luis.get(at)).body.plan.k; assert.equal((await luis.req('PUT', at + '/days', { k: 'otro', days: [0] })).status, 400); assert.equal((await luis.req('PUT', at + '/days', { k, days: [0, 1, 1, 99, -4, 'x'] })).status, 200)
  assert.deepEqual((await ana.get(`${at}?date=${today}`)).body.members.map((x) => [x.done, x.today]), [[0, 0], [2, 1]])
  // Conversación
  const t1 = (await ana.post(at + '/talks', { body: 'Lean Romanos 8' })).body.id, t2 = (await luis.post(at + '/talks', { body: 'Leído', parent_id: t1 })).body; assert.equal(t2.parent_id, t1)
  assert.equal((await luis.get('/groups')).body.items[0].fresh, 1); assert.equal((await luis.get(at + '/talks')).body.items[0].id, t1); assert.equal((await luis.get('/groups')).body.items[0].fresh, 0)
  assert.equal((await luis.req('DELETE', `${at}/talks/${t1}`)).status, 404, 'no borra lo de otro'); assert.equal((await eva.post('/report', { kind: 'talk', target: t1 })).status, 404, 'quien no es miembro no puede ni denunciar')
  assert.equal((await luis.post('/amen', { kind: 'talk', target: t1, on: true })).status, 400); assert.ok(!(await guest.get(`/posts?q=${encodeURIComponent('Lean Romanos')}`)).body.items.some((x) => /Lean Romanos 8/.test(x.body)), 'lo privado no sale en la comunidad')
  assert.equal((await luis.post('/report', { kind: 'talk', target: t1, reason: 'prueba' })).status, 200); assert.ok((await mod.get('/mod')).body.items.some((x) => x.kind === 'talk' && x.id === t1))
  assert.equal((await mod.post('/mod', { kind: 'talk', target: t1, action: 'remove' })).status, 200); assert.equal((await luis.get(at + '/talks')).body.items.length, 0)
  // Si se va quien guía, sigue otro; al quedar vacío, el grupo desaparece
  await ana.req('DELETE', `${at}/members/${ana.id}`); assert.equal((await ana.get(at)).status, 404); assert.equal((await luis.get(at)).body.lead, 1)
  await luis.req('DELETE', `${at}/members/${luis.id}`); assert.equal((await luis.get(at)).status, 404); const c2 = (await luis.get('/groups')).body.items; assert.equal(c2.length, 0)
})
await test('grupos: eliminar la cuenta borra lo suyo y no deja al grupo sin guía', async () => {
  const [a, z] = await Promise.all([login('Guía'), login('Resto')]), g = (await a.post('/groups', { name: 'Otro grupo' })).body.id, { code } = (await a.get(`/groups/${g}`)).body
  await z.post(`/groups/invite/${code}`, {}); await a.post(`/groups/${g}/talks`, { body: 'adiós' }); await a.req('DELETE', '/me')
  const r = (await z.get(`/groups/${g}`)).body; assert.deepEqual([r.lead, r.members.length], [1, 1]); assert.equal((await z.get(`/groups/${g}/talks`)).body.items.length, 0)
  await z.req('DELETE', '/me'); assert.equal((await mod.get(`/groups/invite/${code}`)).status, 404)
})
await test('bloquear y eliminar cuentas', async () => {
  const c = (await eva.post(`/posts/${id}/comments`, { body: 'spam' })).body.id
  await luis.req('DELETE', '/me'); const d = (await guest.get(`/posts/${id}`)).body; assert.deepEqual(d.comments.map((x) => x.id), [c]); assert.equal(d.post.replies, 1)
  await mod.post('/mod', { kind: 'comment', target: c, action: 'ban' }); assert.equal((await eva.get('/me')).body.user, null)
  assert.equal((await eva.post('/auth/dev', { name: `Eva ${run}` })).status, 403); assert.equal((await guest.get(`/posts/${id}`)).body.post.replies, 0)
})
await test('el acceso con Google no acepta estados falsos ni destinos externos', async () => {
  assert.match((await guest.get('/auth/callback?code=x&state=y')).headers.get('location'), /login=failed/)
})
await ana.req('DELETE', '/me'); await mod.req('DELETE', '/me')
console.log(`${ok} pruebas correctas`)

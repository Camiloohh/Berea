// Recorridos completos en un navegador real. Requiere Chrome y el servidor local (npm run preview).
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const U = process.env.BASE ?? 'http://localhost:8787', run = Date.now().toString(36)
const b = await chromium.launch({ channel: 'chrome' })
let ok = 0
// El servidor se reinicia al reconstruir: esperamos a que atienda
for (let i = 0; i < 60; i++) { if (await fetch(U + '/api/me').then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 250)) }
async function page(o = {}, prefs) {
  const c = await b.newContext({ viewport: { width: 1366, height: 700 }, locale: 'es-CO', serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'], ...o }), p = await c.newPage()
  p.setDefaultTimeout(4000)
  p.errors = []
  p.on('pageerror', (e) => p.errors.push(e.message))
  p.on('console', (m) => m.type() === 'error' && !/status of 4|ERR_/.test(m.text()) && p.errors.push(m.text()))
  if (prefs) await p.addInitScript((x) => { if (!localStorage.prefs) localStorage.prefs = JSON.stringify(x) }, prefs)
  p.at = async (path) => { await p.goto(U + path); if (path.startsWith('/biblia')) await p.waitForSelector('.half .v, .scr .v') }
  p.verse = (n) => p.locator(`.half .v[data-v="${n}"], .scr .v[data-v="${n}"]`).first()
  p.tapVerse = (n) => p.evaluate((n) => { const v = [...document.querySelectorAll(`.half .v[data-v="${n}"], .scr .v[data-v="${n}"]`)].at(-1); v.click() }, n)
  p.login = async (name) => { await p.click('.bar-top >> text=Entrar'); await p.fill('#dev', name); await p.click('.dev button'); await p.waitForSelector('.me') }
  return p
}
const test = async (name, fn) => {
  const t = Date.now(); let p
  try { p = await fn(); assert.deepEqual(p.errors, []); ok++; console.log(`  ✓ ${name} (${((Date.now() - t) / 1000).toFixed(1)}s)`) }
  catch (e) { process.exitCode = 1; console.log(`  ✗ ${name}\n    ${String(e.stack).split('\n').slice(0, 7).join('\n    ')}`) }
  finally { await p?.context().close() }
}
const none = { motion: 'none', lang: 'es' }
/** Recorre todas las páginas de un libro y comprueba que cada versículo aparece entero, una vez y en orden. */
const wholeBook = (ver, slug, extra, o) => async () => {
  const p = await page(o, { ...none, ver, ...extra }); await p.at(`/biblia/${slug}/1`)
  await p.waitForFunction(() => !document.querySelector('.scrub .num').textContent.includes('…'))
  const r = await p.evaluate(async ({ ver }) => {
    const b = +document.querySelector('.bk').dataset.b, d = await (await fetch(`/bible/${ver}/${b}.json`)).json(), seen = [], bad = []
    const want = d.c.flatMap((c, i) => c.flatMap((t, j) => (t.replace(/[\uE000-\uE008]/g, '').trim() ? [`${i + 1}:${j + 1}`] : [])))
    for (let k = 0; k < 400; k++) {
      for (const side of ['l', 'r']) {
        const pg = document.querySelector(`.half.${side}`).getBoundingClientRect()
        for (const clip of document.querySelectorAll(`.half.${side} .clip`)) {
          const box = clip.getBoundingClientRect(), L = parseFloat(getComputedStyle(clip).lineHeight)
          if (box.bottom > pg.bottom - 36 || box.right > pg.right - 10) bad.push(`se sale de la página en ${seen.at(-1)}`)
          for (const n of clip.querySelectorAll('.n')) { const x = n.getBoundingClientRect(), m = x.top + x.height / 2; if (m > box.top && m < box.bottom) seen.push(`${n.closest('.v').dataset.c}:${n.closest('.v').dataset.v}`) }
          const lines = box.height / L; if (Math.abs(lines - Math.round(lines)) > 0.02) bad.push('línea cortada')
          for (const x of clip.querySelectorAll('.b')) { const h = x.offsetHeight / L; if (Math.abs(h - Math.round(h)) > 0.02) bad.push(`bloque fuera de rejilla ${x.className} ${h}`) }
        }
      }
      if (+document.querySelector('.bk').dataset.b !== b || seen.at(-1) === want.at(-1)) break
      document.querySelector('.turn.next').click(); await new Promise((r) => setTimeout(r))
      await new Promise((r) => setTimeout(r, 4))
    }
    return { want, seen, bad: bad.slice(0, 5) }
  }, { ver })
  assert.deepEqual(r.bad, []); assert.deepEqual(r.seen, r.want)
  return p
}
const parts = [
  ['paginado: Judas, VBL, 1366', wholeBook('vbl', 'judas', {})],
  ['paginado: Juan, BSB, letra mediana', wholeBook('bsb', 'juan', { size: 2 })],
  ['paginado: Rut, RV1909, letra enorme', wholeBook('rv1909', 'rut', { size: 5 })],
  ['paginado: Efesios, KJV, 2 columnas en tableta', wholeBook('kjv', 'efesios', { cols: 2, size: 0 }, { viewport: { width: 1024, height: 768 } })],
  ['paginado: Oseas en poesía, BSB, 1920', wholeBook('bsb', 'oseas', { size: 3 }, { viewport: { width: 1920, height: 1000 } })],
  ['paginado: Malaquías en hebreo', wholeBook('orig', 'malaquias', { size: 2 })],
  ['paginado: Rut en hebreo moderno, 2 columnas de derecha a izquierda', wholeBook('heb', 'rut', { cols: 2, size: 0 })],
  ['paginado: Santiago en griego', wholeBook('orig', 'santiago', {})],
  ['paginado: Efesios en árabe', wholeBook('svd', 'efesios', { size: 1 })],
  ['paginado: Filipenses en chino', wholeBook('cus', 'filipenses', { size: 3 })],
  ['paginado: Rut en hindi', wholeBook('irv', 'rut', {})],
  ['paginado: Colosenses en NBV, con versículos unidos', wholeBook('nbv', 'colosenses', {})],
  ['elegir versión: buscador, nombres en tu idioma y texto de derecha a izquierda', async () => {
    const p = await page({}, none); await p.at('/biblia/juan/1/1'); await p.click('.pill.thin'); await p.waitForSelector('.vers h3 >> text=Idiomas originales'); await p.fill('.dlg input[type=search]', 'arabe'); await p.waitForFunction(() => document.querySelectorAll('.vers button').length === 1); await p.click('.vers button')
    await p.waitForSelector('.half .cols[lang="ar"][dir="rtl"]'); assert.equal(await p.locator('.dlg').count(), 0); assert.equal(await p.locator('.half .ph b').first().textContent(), 'Juan'); await p.reload(); await p.waitForSelector('.half .cols[lang="ar"] .v')
    await p.click('[aria-label="Ajustes"]'); await p.click('.pickv'); await p.click('.vers >> text=Original romanizado'); await p.waitForFunction(() => document.querySelector('.half .v')?.textContent.startsWith('En archē')); assert.equal(await p.locator('.dlg').count(), 0); return p
  }],
  ['subrayar en hebreo y en chino por palabras', async () => {
    const p = await page({}, { ...none, ver: 'orig' }); await p.at('/biblia/genesis/1'); await p.click('.pen-b')
    const at = (i) => p.evaluate((i) => { const v = document.querySelector('.half .v[data-v="1"]'), w = document.createTreeWalker(v, 4), n = w.nextNode(), r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2] }, i)
    const word = await p.evaluate(() => document.querySelector('.half .v[data-v="1"]').textContent.split(' ')[1]), i = await p.evaluate(() => document.querySelector('.half .v[data-v="1"]').textContent.indexOf(' ') + 4)
    await p.mouse.click(...await at(i)); await p.waitForTimeout(150); assert.deepEqual(await p.locator('.half mark').allTextContents(), [word])
    const q = await page({}, { ...none, ver: 'cus' }); await q.at('/biblia/juan/3/16'); await q.click('.pen-b'); const xy = await q.evaluate(() => { const v = document.querySelector('.half .v[data-v="16"]'), n = document.createTreeWalker(v, 4).nextNode(), r = document.createRange(); r.setStart(n, 3); r.setEnd(n, 4); const b = r.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] })
    await q.mouse.click(...xy); await q.waitForTimeout(150); const m = (await q.locator('.half mark').allTextContents()).join(''); assert.ok(m.length > 0 && m.length < 5, m); assert.deepEqual(q.errors, []); await q.context().close(); return p
  }],
  ['pasar páginas no vuelve a pedir los comentarios del libro', async () => {
    const p = await page({}, none); let n = 0; p.on('request', (r) => { if (r.url().includes('/api/book/')) n++ }); await p.at('/biblia/salmos/20'); await p.waitForTimeout(600); const was = await p.locator('.pf').first().textContent()
    for (let i = 0; i < 3; i++) { await p.click('.turn.next'); await p.waitForTimeout(300) } assert.notEqual(await p.locator('.pf').first().textContent(), was); assert.equal(n, 1); return p
  }],
  ['comparar versiones y añadir otra', async () => {
    const p = await page({}, none); await p.at('/biblia/juan/3/16'); await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Comparar'); await p.waitForSelector('.cmp [lang="el"]:has-text("ἠγάπησεν")'); await p.waitForSelector('.cmp >> text=ēgapēsen'); assert.equal(await p.locator('.cmp').count(), 7)
    await p.click('.study >> text=Añadir versión'); await p.fill('.dlg input[type=search]', 'ruso'); await p.click('.vers button'); await p.click('.dlg >> text=Listo'); await p.waitForSelector('.cmp [lang="ru"]:has-text("возлюбил")'); await p.reload(); await p.waitForSelector('.half .v'); await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Comparar'); await p.locator('[aria-label^="Quitar"]').click(); await p.waitForFunction(() => document.querySelectorAll('.cmp').length === 7)
    await p.click('.cmp >> text=Nueva Biblia Viva'); await p.waitForFunction(() => document.querySelector('.pill.thin').textContent === 'NBV'); return p
  }],
  ['gramática, diccionario y concordancia con filtros', async () => {
    const p = await page({}, none); await p.at('/biblia/juan/3/16'); await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Palabras'); await p.click('.il >> text=ēgapēsen')
    await p.waitForSelector('.word .as >> text=ἠγάπησεν'); await p.click('.folds >> text=Gramática en Juan 3:16'); await p.waitForSelector('.parse >> text=Verbo · aoristo · voz activa · indicativo · 3.ª persona singular'); await p.waitForSelector('.helps dd >> text=Ve la acción como un todo'); assert.equal(await p.locator('.folds >> text=En los manuscritos').count(), 0)
    // Las fuentes, solo al final: ni el origen ni los títulos hablan de «Strong»
    assert.equal(await p.locator('.study-b >> text=/Strong/').count(), await p.locator('.sources >> text=/Strong/').count())
    await p.click('.folds >> text=Diccionario'); await p.waitForSelector('.dict .ref >> text=John 8:42')
    await p.click('.folds >> text=Concordancia'); await p.waitForSelector('.folds .xr .vt >> text=Amarás á tu prójimo'); const total = parseInt(await p.textContent('.folds [role="status"]')); assert.ok(total > 100)
    await p.selectOption('.filters select >> nth=0', '43'); await p.waitForFunction((n) => parseInt(document.querySelector('.folds [role="status"]').textContent) < n, total); assert.ok((await p.locator('.folds .xr > .ref').allTextContents()).every((x) => x.startsWith('Juan ')))
    await p.selectOption('.filters select >> nth=1', 'Presente · voz activa · subjuntivo'); await p.waitForSelector('.folds .xr >> text=Juan 3:16', { state: 'detached' }); assert.equal(await p.locator('.folds .xr').count(), await p.locator('.folds .xr:has(.fm small:text-is("Presente · voz activa · subjuntivo"))').count()); assert.ok(await p.locator('.folds .xr >> text=Juan 13:34').count())
    await p.click('.study >> text=Todas las palabras'); await p.waitForSelector('.il'); return p
  }],
  ['diferencias entre manuscritos y lo escrito en hebreo', async () => {
    const p = await page({ viewport: { width: 360, height: 760 }, hasTouch: true }, none), words = async (path) => { await p.at(path); await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Palabras'); await p.waitForSelector('.il button') }
    await words('/biblia/juan/1/18'); await p.click('.ms > summary'); await p.waitForSelector('.ms .alt >> text=υἱός'); await p.click('.il .diff'); await p.click('.folds >> text=En los manuscritos'); await p.waitForSelector('.folds .ms >> text=THGNT'); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await words('/biblia/romanos/8/1'); await p.click('.ms > summary'); await p.waitForSelector('.ms >> text=μὴ κατὰ σάρκα περιπατοῦσιν ἀλλὰ κατὰ πνεῦμα')
    await words('/biblia/juan/8/5'); await p.click('.ms > summary'); await p.waitForSelector('.ms >> text=corchetes dobles')
    await words('/biblia/genesis/9/21'); await p.click('.il .diff'); await p.click('.folds >> text=En los manuscritos'); await p.waitForSelector('.folds .ms >> text=ketiv'); await p.waitForSelector('.folds .ms >> text=אָהֳלֹה')
    await p.click('.folds >> text=Diccionario'); await p.waitForSelector('.dict >> text=tent'); await p.waitForSelector('.sources >> text=Brown'); return p
  }],
  ['palabra por palabra, origen, raíces y explicarla; un moderador la verifica', async () => {
    const p = await page({}, none); await p.at('/biblia/salmos/23/6'); await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Palabras'); await p.waitForSelector('.il[dir="rtl"] button'); const t = await p.locator('.il button').evaluateAll((x) => x.slice(0, 2).map((b) => b.getBoundingClientRect().left)); assert.ok(t[0] > t[1], 'el hebreo empieza a la derecha')
    await p.click('.il >> text=vachesed'); await p.waitForSelector('.word h3 >> text=חֶסֶד'); await p.waitForSelector('.origin .ref >> text=Salmos 136:1'); await p.click('.kin >> text=chasad'); await p.waitForSelector('.sources >> text=H2616'); await p.click('.study >> text=Volver'); await p.waitForSelector('.sources >> text=H2617')
    await p.click('text=Explicar esta palabra'); await p.waitForURL('**/comunidad/nuevo?type=word&strong=H2617**'); assert.equal(await p.inputValue('.form label:has-text("Palabra que explicas") input'), 'chesed'); await p.fill('.form textarea', `Amor que cumple lo que promete ${run}`); await p.click('.form .btn.main'); await p.waitForSelector('#dev'); await p.fill('#dev', 'Lidia ' + run); await p.click('.dev button'); await p.waitForSelector('.me'); await p.click('.form .btn.main'); await p.waitForURL('**/aporte/*'); await p.waitForSelector('.chk >> text=Sin verificar')
    const url = p.url(), m = await page({}, none); await m.at('/'); await m.evaluate((n) => fetch('/api/auth/dev', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: n, mod: 1 }) }), 'Moderadora ' + run); await m.at('/moderacion'); const card = m.locator('article', { hasText: run }); await card.locator('text=Verificar').first().click(); await card.waitFor({ state: 'detached' }); assert.deepEqual(m.errors, [])
    await p.goto(url); await p.waitForSelector('.chk.ok >> text=Verificada'); await p.goto(U + '/biblia/salmos/23/6'); await p.waitForSelector('.half .v'); await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Palabras'); await p.click('.il >> text=vachesed'); await p.waitForSelector(`.study .post:has(.chk.ok) >> text=${run}`)
    await m.goto(url); await m.click('text=Eliminar'); await m.click('.dlg .danger'); await m.waitForURL('**/comunidad'); await m.context().close(); return p
  }],
  ['buscar en el original con nuestras letras, en griego y en chino', async () => {
    const p = await page({}, { ...none, ver: 'orig' }); await p.at('/biblia/juan/3'); await p.keyboard.press('/'); await p.fill('.find input', 'agape'); await p.waitForSelector('.hits .hit >> text=agapē', { timeout: 20000 }); await p.fill('.find input', 'λογος ην'); await p.waitForSelector('.hits >> text=Juan 1:1', { timeout: 20000 })
    await p.fill('.find input', 'misericordia'); await p.click('text=Buscar en Reina-Valera 1909', { timeout: 20000 }); await p.waitForSelector('.hits .hit >> text=misericordia', { timeout: 20000 })
    const q = await page({}, { ...none, ver: 'cus' }); await q.at('/biblia/juan/3'); await q.keyboard.press('/'); await q.fill('.find input', '爱世人'); await q.waitForSelector('.hits >> text=Juan 3:16', { timeout: 20000 }); assert.equal(await q.locator('.hit').first().textContent(), '爱世人'); await q.context().close(); return p
  }],
  ['subrayar un versículo y un fragmento, y que perdure', async () => {
    const p = await page({}, none); await p.at('/biblia/rut/1'); await p.waitForLoadState('networkidle')
    await p.tapVerse(2); await p.click('.dot.c2'); assert.equal(await p.verse(2).locator('mark.c2').count() > 0, true)
    // selección real con el ratón dentro del versículo 3
    const word = await p.evaluate(() => { const v = document.querySelector('.half .v[data-v="3"]'), w = document.createTreeWalker(v, 4); const n = w.nextNode(); const r = document.createRange(); r.setStart(n, 0); r.setEnd(n, 9); const x = r.getBoundingClientRect(); return { x: x.left, y: x.top + x.height / 2, r: x.right, t: r.toString() } })
    await p.mouse.move(word.x + 1, word.y); await p.mouse.down(); await p.mouse.move(word.r, word.y, { steps: 5 }); await p.mouse.up()
    await p.waitForSelector('.bar'); await p.waitForTimeout(350); await p.click('.dot.c3'); assert.equal(await p.locator('.penning').count(), 0)
    const mark = () => p.verse(3).locator('mark.c3').allTextContents().then((x) => x.join(''))
    assert.equal(await mark(), word.t)
    await p.waitForTimeout(600); await p.reload(); await p.waitForSelector('.half .v, .scr .v'); assert.equal(await mark(), word.t)
    await p.tapVerse(2); await p.click('[aria-label="Borrador"]'); assert.equal(await p.verse(2).locator('mark').count(), 0)
    await p.goto(U + '/mi-estudio?t=hl'); await p.locator('.rows mark').first().filter({ hasText: /\S/ }).waitFor(); assert.equal((await p.locator('.rows mark').first().textContent()).trim(), word.t.trim())
    return p
  }],
  ['rotulador: palabras, varios versículos, deshacer, borrar y casillas', async () => {
    const p = await page({}, none); await p.at('/biblia/rut/1')
    const spot = (n, word) => p.evaluate(([n, word]) => { const v = document.querySelector(`.half .v[data-c="1"][data-v="${n}"]`), w = document.createTreeWalker(v, 4); for (let x; (x = w.nextNode());) { const i = x.data.indexOf(word); if (i < 0) continue; const r = document.createRange(); r.setStart(x, i + 1); r.setEnd(x, i + 2); const q = r.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2] } }, [n, word])
    const drag = async (a, z) => { await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, { steps: 3 }); await p.mouse.move(...z, { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(120) }
    const marks = () => p.locator('.half mark').allTextContents()
    await p.click('.pen-b'); await drag(await spot(1, 'días'), await spot(1, 'jueces')); assert.deepEqual(await marks(), ['días que gobernaban los jueces']); assert.equal(await p.locator('.cells-r .has').count(), 1)
    await p.mouse.click(...await spot(1, 'hambre')); await p.waitForTimeout(120); assert.equal((await marks()).at(-1), 'hambre')
    await p.click('[aria-label="Deshacer el último trazo"]'); assert.deepEqual(await marks(), ['días que gobernaban los jueces'])
    // La página se repinta a mitad del trazo (llegan comentarios): las palabras de los extremos no se pierden
    for (const late of [false, true]) {
      const [a, z] = [await spot(3, 'Elimelech'), await spot(3, 'Noemi')], redo = () => p.evaluate(() => document.querySelectorAll('.half .pg').forEach((x) => { x.innerHTML = x.innerHTML }))
      await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(a[0] + 12, a[1]); if (!late) await redo(); await p.mouse.move(...z, { steps: 3 }); if (late) await redo(); await p.mouse.up(); await p.waitForTimeout(120)
      const m = (await marks()).slice(1).join(''); assert.ok(m.startsWith('Elimelech') && m.endsWith('Noemi'), m); await p.click('[aria-label="Deshacer el último trazo"]')
    }
    await p.click('.dot.c3'); await drag(await spot(2, 'nombre'), await spot(1, 'hambre')); const two = await marks(); assert.ok(two[1].startsWith('hambre')); assert.ok(two.at(-1).endsWith('nombre'))
    await p.click('[aria-label="Borrador"]'); await p.mouse.click(...await spot(1, 'gobernaban')); await p.waitForTimeout(120); assert.ok(!(await marks()).join().includes('gobernaban'))
    assert.equal(await p.locator('.sel').count(), 0); await p.keyboard.press('Escape'); assert.equal(await p.locator('.penning').count(), 0); return p
  }],
  ['rotulador con el dedo en celular', async () => {
    const p = await page({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, none); await p.at('/biblia/juan/3'); await p.tap('.pen-b'); const cdp = await p.context().newCDPSession(p)
    const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), box = await p.locator('.scr .v[data-v="1"]').evaluate((v) => { const r = v.getClientRects()[0]; return [r.left, r.top + r.height / 2] })
    await T('touchStart', box[0] + 30, box[1]); for (let i = 1; i <= 8; i++) await T('touchMove', box[0] + 30 + i * 18, box[1]); await T('touchEnd'); await p.waitForSelector('.scr mark'); const n = await p.locator('.scr mark').count()
    await T('touchStart', 200, 600); for (let i = 1; i <= 8; i++) { await T('touchMove', 200, 600 - i * 40); await p.waitForTimeout(16) } await T('touchEnd'); await p.waitForTimeout(300); assert.ok(await p.evaluate(() => scrollY > 100)); assert.equal(await p.locator('.scr mark').count(), n); return p
  }],
  ['inicio: publicar, ver el pasaje citado y responder sin salir', async () => {
    const p = await page({}, none); await p.at('/'); await p.fill('.qk textarea', `Reflexión ${run} sobre Tito 3:5`); await p.waitForSelector('.qk .pq >> text=Tito 3:5'); await p.waitForSelector('.qk .pq .vt >> text=misericordia'); assert.ok(await p.evaluate(() => document.activeElement.matches('.qk textarea')), 'citar no debe quitar el cursor'); await p.click('.qk >> text=Publicar'); await p.waitForSelector('#dev'); await p.fill('#dev', 'Ada ' + run); await p.click('.dev button'); await p.waitForSelector('.me')
    assert.match(await p.inputValue('.qk textarea'), new RegExp(run)); await p.click('.qk >> text=Publicar'); const card = p.locator('.soc-f .post', { hasText: `Reflexión ${run} sobre` }).first(); await card.waitFor(); await card.locator('.pq .vt').filter({ hasText: /misericordia/ }).waitFor()
    await card.locator('text=Responder').click(); await card.locator('textarea').fill('Amén a eso'); await card.locator('.quick .btn').click(); await card.locator('.cm.mini >> text=Amén a eso').waitFor(); await card.locator('text=1 respuesta').waitFor()
    await p.click('.day >> text=Escribir mi reflexión'); await p.waitForSelector('.qk .pq'); await p.waitForSelector('.tab66 .lit[title^="Tito"]'); await p.click('.tab66 [title^="Tito"]'); await p.waitForURL('**/comunidad?book=56'); await p.waitForSelector(`.post >> text=${run}`); return p
  }],
  ['ir y volver entre secciones sin recargar', async () => {
    const p = await page({}, none); await p.at('/biblia/juan/3')
    for (const x of ['Inicio', 'Biblia', 'Mapas', 'Biblia', 'Árbol', 'Comunidad', 'Biblia', 'Mi estudio', 'Biblia']) {
      await p.click(`.bar-top .nav >> text=${x}`)
      await p.waitForSelector({ Inicio: '.day-r', Biblia: '.half .v', Mapas: '.mp canvas', Árbol: '.tr canvas', Comunidad: '.feed, .empty', 'Mi estudio': '.empty, .rows' }[x])
      if (x === 'Biblia') { await p.waitForSelector('.cells-r i.now'); assert.equal(await p.locator('.scrub').count(), 1) }
    }
    // Girar la tableta: del libro a la lectura continua y de vuelta
    await p.setViewportSize({ width: 600, height: 900 }); await p.waitForSelector('.scr .v'); await p.setViewportSize({ width: 1280, height: 800 }); await p.waitForSelector('.half .v'); await p.waitForSelector('.cells-r i.now'); assert.equal(await p.locator('.scr').count(), 0)
    return p
  }],
  ['nota privada con cita enlazada', async () => {
    const p = await page({}, none); await p.at('/biblia/juan/3/5'); await p.click('.bar >> text=Nota'); await p.fill('.study textarea', 'Comparar con Ezequiel 36:25'); await p.waitForSelector('.note-p .ref'); await p.waitForTimeout(700)
    await p.click('.study-h .icon'); assert.equal(await p.locator('.half .n.noted').count(), 1)
    return p
  }],
  ['conectar dos versículos escribiendo la cita', async () => {
    const p = await page({}, none); await p.at('/biblia/juan/3/5'); await p.click('.bar >> text=Conectar'); await p.fill('.linking input', 'esto no es'); await p.click('.linking .main'); await p.waitForSelector('.toast.on')
    await p.fill('.linking input', 'tito 3:5'); await p.click('.linking .main'); await p.fill('.dlg textarea', 'Agua y Espíritu'); await p.click('.dlg .btn.main'); await p.waitForSelector('.study >> text=Mis conexiones'); await p.waitForSelector('.study >> text=Tito 3:5')
    await p.goto(U + '/biblia/tito/3/5'); await p.waitForSelector('.half .n.linked'); await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Referencias'); await p.waitForSelector('.study >> text=Agua y Espíritu')
    return p
  }],
  ['comentar desde la Biblia, verlo en la página y en la comunidad', async () => {
    const p = await page({}, none); await p.at('/biblia/filipenses/4/13'); await p.click('.bar >> text=Estudiar'); await p.fill('.study textarea', `Fuerza en Cristo ${run}, ver 2 Co 12:9`); await p.click('.study >> text=Publicar')
    await p.waitForSelector('#dev'); await p.fill('#dev', 'Rosa ' + run); await p.click('.dev button'); await p.waitForSelector('.me'); await p.click('.study .btn.main'); await p.waitForSelector(`.study .post >> text=${run}`); await p.waitForSelector('.half .n.talk')
    await p.click('.study .post >> text=Amén'); await p.waitForSelector('.study .act.on')
    await p.goto(U + '/comunidad'); await p.waitForSelector(`.post >> text=${run}`); const cite = p.locator('.post', { hasText: `Fuerza en Cristo ${run}` }).locator('.rich .ref').first(); await cite.hover(); await p.waitForSelector('.tip:popover-open .vt >> text=gracia')
    await cite.click(); await p.waitForURL('**/biblia/2-corintios/12/9')
    return p
  }],
  ['escribir una prédica con borrador, publicarla, responder y borrar', async () => {
    const p = await page({}, none); await p.at('/comunidad'); await p.login('Pedro ' + run); await p.click('text=Compartir >> nth=0'); await p.click('.types >> text=Prédica'); await p.fill('#passage', 'salmo 23'); await p.fill('.form label:has-text("Título") input', 'El buen pastor ' + run)
    await p.fill('.form textarea', '## Introducción\n**Jehová** es mi pastor (Salmo 23:1).\n- Juan 10:11\n- <img src=x onerror=alert(1)>'); await p.waitForSelector('.found >> text=Juan 10:11'); await p.waitForSelector('text=Borrador guardado'); await p.reload(); assert.match(await p.inputValue('.form textarea'), /buen|pastor/)
    await p.click('.form .btn.main'); await p.waitForURL('**/aporte/*'); await p.waitForSelector('.rich h3'); assert.equal(await p.locator('.rich li').count(), 2); assert.equal(await p.locator('.rich img').count(), 0)
    await p.fill('.cms textarea', 'Gloria a Dios'); await p.click('.cms .btn.main'); await p.waitForSelector('.cm >> text=Gloria a Dios'); await p.click('.post.full >> text=Eliminar'); await p.click('.dlg .danger'); await p.waitForURL('**/comunidad')
    return p
  }],
  ['cuadernos: guardar pasaje, nota y palabra, escribir, ordenar, exportar y deshacer', async () => {
    const p = await page({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, acceptDownloads: true }, none); await p.addInitScript(() => { window.print = () => { window.printed = document.querySelector('.paper').innerText } })
    await p.at('/biblia/salmos/23/6'); await p.tap('.bar >> text=Estudiar'); await p.tap('.tabs >> text=Mi nota'); await p.fill('.study textarea', 'Mi nota del salmo'); await p.waitForTimeout(700)
    await p.tap('.nb-b'); await p.fill('.dlg .field', 'El amor fiel'); await p.tap('.dlg >> text=Crear'); await p.waitForSelector('.toast >> text=El amor fiel')
    await p.tap('.nb-b'); await p.waitForSelector('.nb-pick .ic + span + .ic'); await p.tap('.nb-pick button'); await p.waitForSelector('.toast >> text=Ya estaba')
    await p.tap('.tabs >> text=Palabras'); await p.locator('.il button', { hasText: 'vachesed' }).tap(); await p.locator('.study .btn', { hasText: 'Guardar en un cuaderno' }).tap(); await p.tap('.nb-pick button'); await p.waitForSelector('.toast >> text=Guardado en'); await p.tap('.toast button'); await p.waitForURL('**/mi-estudio/cuaderno/*')
    const n = (k) => p.waitForFunction((k) => document.querySelectorAll('.nb-l > li').length === k, k), order = () => p.locator('.nb-l > li').evaluateAll((x) => x.map((e) => e.querySelector('.nb-v .ref, h3')?.textContent))
    await n(2); await p.waitForSelector('.nb-l >> text=Mi nota del salmo'); await p.fill('.nb-add .field', 'Éxodo 34:6-7; Juan 1:14'); await p.tap('.nb-add .btn.main'); await n(4)
    await p.tap('text=Escribir un texto'); await p.keyboard.type('## Idea central\nComo dice Malaquías 3:6, **no cambia**.'); await p.tap('.nb-e >> text=Listo'); await p.waitForSelector('.nb-l .rich a >> text=Malaquías 3:6'); await p.waitForLoadState('networkidle') // al llegar los textos, los botones se mueven
    // Subir con el menú, mover con el teclado y arrastrar con el ratón
    await p.locator('.nb-l > li').last().locator('[aria-expanded]').tap(); await p.tap('.nb-o >> text=Subir'); assert.equal((await order())[3], 'Idea central')
    await p.locator('.grip').nth(3).focus(); await p.keyboard.press('ArrowUp'); assert.equal((await order())[2], 'Idea central'); assert.ok(await p.evaluate(() => document.activeElement.matches('.nb-l > li:nth-child(3) .grip')), 'el foco acompaña a la pieza')
    await p.evaluate(() => scrollTo(0, 52)); const g = await p.locator('.grip').nth(0).boundingBox(), t = await p.locator('.nb-l > li').nth(1).boundingBox(); await p.mouse.move(g.x + 9, g.y + 9); await p.mouse.down(); await p.mouse.move(g.x + 9, g.y + 60, { steps: 3 }); await p.mouse.move(g.x + 9, Math.min(570, t.y + t.height), { steps: 4 }); await p.waitForTimeout(120); await p.mouse.up(); assert.notEqual((await order())[0], 'Salmo 23:6')
    await p.waitForTimeout(500); const was = await order(); await p.reload(); await n(5); await p.waitForSelector('.nb-w h3'); assert.deepEqual(await order(), was)
    const [d] = await (async () => { await p.tap('.nb-h >> text=Exportar'); return Promise.all([p.waitForEvent('download'), p.tap('.exp >> text=Word')]) })(); assert.equal(d.suggestedFilename(), 'El amor fiel.docx')
    await p.tap('.nb-h >> text=Exportar'); await p.tap('.exp >> text=PDF'); await p.waitForFunction(() => window.printed); const out = await p.evaluate(() => window.printed); for (const x of ['(Salmo 23:6, RV1909)', '(Éxodo 34:6-7, RV1909)', 'Mi nota del salmo', 'chesed', 'Idea central']) assert.ok(out.includes(x), x); assert.ok(out.indexOf('Strong') > out.indexOf('Fuentes'), 'los créditos, al final')
    await p.locator('.nb-l > li').first().locator('[aria-expanded]').tap(); await p.tap('.nb-o >> text=Quitar'); await n(4); await p.tap('.toast >> text=Deshacer'); await n(5); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await p.tap('text=Eliminar cuaderno'); await p.tap('.dlg .danger'); await p.waitForURL('**/mi-estudio'); await p.waitForSelector('.empty'); await p.goto(U + '/mi-estudio?t=notes'); await p.waitForSelector('.rows >> text=Mi nota del salmo'); return p
  }],
  ['evangelios en paralelo: buscar, comparar, cambiar de versión y guardar', async () => {
    const p = await page({}, none); await p.at('/evangelios'); await p.fill('.find input', 'Marcos 6:41'); await p.waitForFunction(() => document.querySelectorAll('.gsp-s a').length === 1); await p.click('.gsp-s a'); await p.waitForFunction(() => document.querySelectorAll('.gsp-c .vt sup').length > 40); assert.equal(await p.locator('.gsp-c > section').count(), 4); assert.match(await p.title(), /^Alimenta a cinco mil/)
    await p.click('.top [aria-label^="Versión"]'); await p.click('.vers >> text=Hebreo y griego'); await p.waitForSelector('.gsp-c .vt[lang="el"]'); await p.click('.top >> text=Cuaderno'); await p.fill('.dlg .nb-new .field', 'Milagros'); await p.click('.dlg >> text=Crear'); await p.click('.toast button'); await p.waitForFunction(() => document.querySelectorAll('.nb-l > li').length === 4)
    await p.at('/biblia/juan/6/11'); if (!await p.locator('.study').count()) await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Referencias'); await p.waitForSelector('.gsp-p >> text=Lucas 9:10-17'); await p.click('text=Leer en paralelo'); await p.waitForURL('**/evangelios/*'); await p.click('.gsp-g a >> nth=1'); await p.waitForSelector('h1 >> text=Camina sobre el mar'); return p
  }],
  ['comentarios clásicos: abrir, seguir leyendo, traducir y saltar a una cita', async () => {
    const p = await page({}, none); await p.at('/biblia/juan/3/16'); if (!await p.locator('.study').count()) await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Referencias'); await p.waitForSelector('.coms'); assert.equal(await p.locator('.com').count(), 0)
    await p.click('.coms >> text=Comentario breve'); await p.waitForSelector('.com h4 >> text=Juan 3:16'); assert.match(await p.locator('.com [lang="en"]').first().textContent(), /God so loved/i)
    const a = p.locator('.com-t').first(); assert.match(await a.getAttribute('href'), /^https:\/\/translate\.google\.com\/\?sl=en&tl=es&op=translate&text=\w/); assert.equal(await a.getAttribute('rel'), 'noopener noreferrer')
    await p.click('.coms >> text=Comentario amplio'); await p.waitForSelector('.com h4 >> text=Juan 3:1-21'); const n = await p.locator('.com-t').count(); await p.click('.com >> text=Seguir leyendo'); await p.waitForFunction((k) => document.querySelectorAll('.com-t').length === k + 1, n); assert.match(await p.locator('.com-by').last().textContent(), /Matthew Henry.*Dominio público/)
    await p.waitForSelector('.com >> text=se interrumpe antes de llegar')
    await p.goto(U + '/biblia/romanos/8/28'); await p.waitForSelector('.half .v, .scr .v'); if (!await p.locator('.study').count()) await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Referencias'); await p.click('.coms >> text=Comentario amplio'); await p.waitForSelector('.com h4 >> text=Romanos 8:26-28'); await p.click('.com >> text=Leer desde el principio'); assert.equal(await p.locator('.com >> text=Leer desde el principio').count(), 0)
    await p.locator('.com [lang="en"] button, .com [lang="en"] a').first().click(); await p.waitForFunction(() => document.querySelector('dialog[open], .dlg, .peek') || !location.pathname.includes('romanos/8/28'))
    await p.goto(U + '/biblia/cantares/1/1'); await p.waitForSelector('.half .v, .scr .v'); if (!await p.locator('.study').count()) await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Referencias'); await p.click('.coms >> text=Comentario amplio'); await p.waitForSelector('.coms >> text=Este comentario no trata este capítulo'); return p
  }],
  ['Antiguo Testamento en Apocalipsis: por libro, lado a lado y desde la Biblia', async () => {
    const p = await page({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, none); await p.at('/apocalipsis'); await p.waitForSelector('.gsp-s a'); assert.equal(await p.locator('.gsp-s a').count(), 22)
    await p.click('.chips >> text=Zacarías'); await p.waitForURL('**/apocalipsis?libro=38'); await p.click('.gsp-s a >> text=Mirarán al que traspasaron'); await p.waitForSelector('#a7 >> text=Zacarías 12:10-12'); await p.waitForFunction(() => { const y = document.querySelector('#a7').getBoundingClientRect().top; return y > -5 && y < 300 }); assert.match(await p.title(), /^Apocalipsis 1/)
    await p.click('#a7 >> .ref >> nth=0'); await p.goto(U + '/biblia/daniel/7/13'); await p.waitForSelector('.half .v, .scr .v'); if (!await p.locator('.study').count()) await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Referencias'); await p.waitForSelector('.here-e >> text=Apocalipsis 14:14'); await p.click('text=Ver lado a lado'); await p.waitForURL('**/apocalipsis/1?ver=*'); return p
  }],
  ['posturas: las cuatro a la vez, con sus fuentes, y guardar en un cuaderno', async () => {
    const p = await page({}, none); await p.at('/biblia/apocalipsis/20/4'); if (!await p.locator('.study').count()) await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Referencias'); await p.click('text=Comparar posturas'); await p.waitForURL('**/posturas/mil-anos'); await p.waitForSelector('.vw-c h2')
    assert.deepEqual(await p.locator('.vw-c h2').allTextContents(), ['Amilenial', 'Postmilenial', 'Premilenial', 'Preterista']); await p.click('text=Leer Apocalipsis 20:1-10'); await p.waitForFunction(() => document.querySelectorAll('.vw-t sup').length === 10)
    assert.equal(await p.locator('.vw-c .sources >> text=en Berea, pestaña Referencias').count(), 1); assert.equal(await p.locator('.vw-c a[target=_blank]').first().getAttribute('rel'), 'noopener'); await p.click('.gsp-g a'); await p.waitForURL('**/posturas/cuando'); await p.click('a >> text=Posturas sobre el fin'); await p.waitForSelector('.vw-g'); assert.equal(await p.locator('.gsp-s a').count(), 13)
    await p.goto(U + '/posturas/no-existe'); await p.waitForSelector('.vw-g'); return p
  }],
  ['línea de tiempo: épocas, ficha, contemporáneos, búsqueda y profecías', async () => {
    const p = await page({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, none); await p.at('/linea-de-tiempo'); await p.waitForSelector('.tl-b >> text=Acab'); await p.waitForFunction(() => { const r = document.querySelector('.chips [aria-pressed=true]').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth })
    await p.click('.chips >> text=Judá sola'); await p.waitForURL('**epoca=judea-y-exilio'); await p.click('.tl-b >> text=Ezequías'); await p.waitForSelector('.dlg >> text=715-686 a. C.'); await p.click('.dlg .chips >> text=Isaías'); await p.waitForSelector('.dlg h2 >> text=Isaías'); await p.click('.dlg-x')
    // Ningún nombre tapa a otro
    for (const e of ['patriarcas', 'reino-unido', 'dos-reinos', 'judea-y-exilio', 'regreso', 'entre-testamentos', 'jesus-y-la-iglesia']) { await p.goto(U + '/linea-de-tiempo?epoca=' + e); await p.waitForSelector('.tl-b'); assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.tl-r')].flatMap((r) => { const b = [...r.children].map((x) => { const s = x.querySelector('span').getBoundingClientRect(), q = x.getBoundingClientRect(); return [q.left, Math.max(q.left + s.width - 8, q.right), x.textContent] }); return b.slice(1).filter((x, i) => x[0] < b[i][1] - 1).map((x) => x[2]) })), [], e) }
    await p.fill('.find input', 'nabuco'); await p.click('.gsp-s a'); await p.waitForSelector('.dlg >> text=605-562 a. C.'); await p.click('.dlg-x'); await p.click('.seg >> text=Profecías'); await p.click('.chips >> text=Varias posturas'); await p.waitForFunction(() => document.querySelectorAll('.pr').length === 6); await p.click('.pr >> text=Comparar posturas >> nth=0'); await p.waitForURL('**/posturas/piedra')
    await p.goto(U + '/biblia/2-reyes/25/8'); await p.waitForSelector('.half .v, .scr .v'); if (!await p.locator('.study').count()) await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Referencias'); await p.click('.here-t a'); await p.waitForSelector('.dlg >> text=586 a. C.'); return p
  }],
  ['el estudio viaja a otro dispositivo y se retira al salir', async () => {
    const p = await page({}, none), name = 'Marta ' + run; await p.at('/biblia/rut/1'); await p.tapVerse(4); await p.click('.dot.c4'); await p.login(name); await p.waitForTimeout(900)
    const q = await page({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, none); await q.at('/'); await q.login(name); await q.goto(U + '/biblia/rut/1'); await q.waitForSelector('.v[data-v="4"] mark.c4'); assert.deepEqual(q.errors, []); await q.context().close()
    await p.click('.me'); await p.click('text=Cerrar sesión'); await p.waitForSelector('.bar-top >> text=Entrar'); assert.equal(await p.locator('mark.c4').count(), 0)
    return p
  }],
  ['pasar páginas: botón, teclado, arrastre, barra y cambio de libro', async () => {
    const p = await page({}, { lang: 'es', motion: 'full' }); await p.at('/biblia/genesis/1'); await p.waitForTimeout(300)
    const num = () => p.locator('.half.l .pf').textContent().then(Number); assert.equal(await num(), 1)
    await p.click('.turn.next'); await p.waitForTimeout(1100); assert.equal(await num(), 3); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(1100); assert.equal(await num(), 1)
    const box = await p.locator('.bk').boundingBox(), y = box.y + 200; await p.mouse.move(box.x + box.width - 8, y); await p.mouse.down(); await p.mouse.move(box.x + box.width * 0.6, y, { steps: 8 }); await p.waitForSelector('.turning'); await p.mouse.move(box.x + 60, y, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(800); assert.equal(await num(), 3)
    // arrastre a medias: la hoja vuelve a su sitio
    await p.mouse.move(box.x + box.width - 8, y); await p.mouse.down(); await p.mouse.move(box.x + box.width - 90, y, { steps: 6 }); await p.waitForTimeout(250); await p.mouse.up(); await p.waitForTimeout(800); assert.equal(await num(), 3)
    for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1200); assert.equal(await num(), 11)
    await p.waitForFunction(() => !document.querySelector('.scrub .num').textContent.includes('…'), null, { timeout: 9000 }); await p.locator('.cells-r i').nth(40).click(); await p.waitForTimeout(1100); assert.equal(await num(), 41)
    await p.goto(U + '/biblia/exodo/1'); await p.waitForSelector('.half .v, .scr .v'); await p.keyboard.press('ArrowLeft'); await p.waitForFunction(() => document.querySelector('.half .ph b')?.textContent === 'Génesis' && !document.querySelector('.turning'), null, { timeout: 6000 }); assert.match(p.url(), /genesis\/50/)
    await p.keyboard.press('ArrowRight'); await p.waitForFunction(() => document.querySelector('.half .ph b')?.textContent === 'Éxodo' && !document.querySelector('.turning'))
    return p
  }],
  ['marcapáginas, versión, idioma y tamaño conservan el lugar', async () => {
    const p = await page({}, none); await p.at('/biblia/juan/15/5'); await p.click('[aria-label="Poner el marcapáginas aquí"]'); await p.waitForSelector('.ribbon.here')
    await p.click('.pill.thin'); await p.click('.vers >> text=Versión Biblia Libre'); await p.click('[aria-label="Ajustes"]'); await p.click('[aria-label="A+"]'); await p.click('[aria-label="A+"]'); await p.click('text=English'); await p.click('.dlg-x'); await p.waitForTimeout(300)
    assert.equal(await p.locator('.pill b').textContent(), 'John 15'); assert.ok(await p.locator('.half .n[data-n="5"]').count())
    await p.goto(U + '/biblia/mateo/1'); await p.waitForSelector('.half .v, .scr .v'); await p.click('.ribbon'); await p.waitForURL('**/john/15/5'); return p
  }],
  ['buscar una frase, saltar y volver', async () => {
    const p = await page({}, none); await p.at('/biblia/juan/3'); await p.keyboard.press('/'); await p.fill('.find input', '"jehova es mi pastor"'); await p.waitForSelector('.hits >> text=Salmo 23:1', { timeout: 8000 }); await p.click('.hits button >> nth=0'); await p.waitForURL('**/salmos/23/1'); assert.match(await p.textContent('.backto'), /Volver a Juan 3/); await p.click('.backto button >> nth=0'); await p.waitForURL('**/juan/3')
    await p.keyboard.press('/'); await p.fill('.find input', '1co 13 4'); await p.keyboard.press('Enter'); await p.waitForURL('**/1-corintios/13/4'); return p
  }],
  ['elegir pasaje y leer en celular', async () => {
    const p = await page({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }, none); await p.at('/biblia/juan/3'); await p.tap('.pill >> nth=0'); await p.tap('.pick >> text=Romanos'); await p.tap('.pick-c >> text="8"'); await p.waitForURL('**/romanos/8'); await p.waitForSelector('.half .v, .scr .v'); await p.tap('text=Capítulo siguiente'); await p.waitForURL('**/romanos/9')
    for (const path of ['/', '/biblia/juan/3', '/comunidad', '/comunidad/nuevo', '/mi-estudio', '/evangelios', '/evangelios/98', '/planes', '/grupos', '/mapas', '/mapas/viajes-de-pablo', '/mapas/tercer-viaje-de-pablo', '/mapas?lugar=jerusalem', '/arbol', '/arbol?persona=jesus', '/arbol?persona=jacob', '/acerca']) { await p.goto(U + path); await p.waitForTimeout(350); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'desborda a lo ancho: ' + path) } return p
  }],
  ['celular: la barra del versículo se quita y no vuelve sola', async () => {
    const p = await page({ viewport: { width: 360, height: 664 }, isMobile: true, hasTouch: true }, none), bars = () => p.locator('.bar').count()
    await p.at('/biblia'); await p.waitForTimeout(400); assert.equal(await bars(), 0, 'entrar a la Biblia no selecciona nada')
    await p.at('/biblia/juan/3/16'); await p.waitForSelector('.bar'); for (const x of await p.locator('.bar button').all()) { const r = await x.boundingBox(); assert.ok(r.x >= 0 && r.x + r.width <= 360, 'botón fuera de la pantalla') }
    await p.tap('.bar > .icon'); await p.waitForTimeout(500); assert.equal(await bars(), 0, 'la ✕ la cierra'); await p.tapVerse(18); await p.waitForSelector('.bar'); await p.tapVerse(18); await p.waitForTimeout(300); assert.equal(await bars(), 0)
    await p.tapVerse(18); await p.waitForSelector('.bar'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); assert.equal(await bars(), 0, 'el botón Atrás del teléfono también')
    // Cambiar de versión conserva el sitio y no selecciona
    await p.evaluate(() => scrollTo(0, 1500)); await p.waitForTimeout(1100); await p.tap('.pill.thin'); await p.tap('.vers >> text=Versión Biblia Libre'); await p.waitForTimeout(700); assert.equal(await bars(), 0); assert.ok(await p.evaluate(() => scrollY > 700)); return p
  }],
  ['celular: cambiar de libro con el panel abierto, volver y seguir donde se iba', async () => {
    const p = await page({ viewport: { width: 360, height: 664 }, isMobile: true, hasTouch: true }, none); await p.at('/biblia/juan/3/16'); await p.tap('.bar >> text=Estudiar'); await p.waitForSelector('.study')
    assert.ok(await p.waitForFunction(() => { const v = document.querySelector('.scr .v[data-v="16"]').getBoundingClientRect(); return v.top > 100 && v.top < document.querySelector('.study').getBoundingClientRect().top }), 'el versículo queda a la vista')
    await p.tap('.pill >> nth=0'); await p.tap('.pick >> text="Salmos"'); await p.tap('.pick-c >> text="119"'); await p.waitForURL('**/salmos/119'); await p.waitForSelector('.scr .v[data-v="176"]') // Juan no tiene capítulo 119
    assert.deepEqual([await p.locator('.study, .bar, dialog').count(), await p.evaluate(() => scrollY)], [0, 0])
    await p.evaluate(() => scrollTo(0, 4000)); await p.waitForTimeout(1100); await p.tap('.nav.bottom >> text=Inicio'); await p.waitForSelector('.day'); await p.goBack(); await p.waitForSelector('.scr .v'); await p.waitForTimeout(300); assert.ok(await p.evaluate(() => Math.abs(scrollY - 4000) < 60), 'Atrás vuelve a la misma altura')
    await p.tap('.nav.bottom >> text=Inicio'); await p.waitForSelector('.day'); await p.tap('.nav.bottom >> text=Biblia'); await p.waitForSelector('.scr .v'); await p.waitForTimeout(300); assert.ok(await p.evaluate(() => scrollY > 3000), 'la pestaña Biblia sigue donde se iba')
    // La hoja se cierra arrastrando su encabezado
    await p.tapVerse(60); await p.tap('.bar >> text=Estudiar'); await p.waitForSelector('.study'); await p.waitForTimeout(500); const cdp = await p.context().newCDPSession(p), h = await p.locator('.study-h').boundingBox(), T = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 150, y }] : [] })
    await T('touchStart', h.y + 20); for (let i = 1; i <= 8; i++) await T('touchMove', h.y + 20 + i * 20); await T('touchEnd'); await p.waitForTimeout(200); assert.equal(await p.locator('.study').count(), 0); return p
  }],
  ['llegar desde un buscador: idioma de la página, título y dirección oficial', async () => {
    const p = await page(); await p.at('/biblia/john/3'); assert.match(await p.title(), /^John 3 · Berean Standard Bible/); assert.equal(await p.locator('#pre').count(), 0)
    assert.equal(await p.evaluate(() => new URL(document.querySelector('link[rel=canonical]').href).pathname), '/biblia/john/3'); await p.goto(U + '/nada'); await p.waitForSelector('meta[name=robots][content=noindex]', { state: 'attached' })
    const q = await page({ javaScriptEnabled: false }); await q.goto(U + '/biblia/juan/3'); assert.ok(await q.locator('#pre >> text=Nicodemo').first().isVisible()); await q.context().close()
    const r = await page({}, none); await r.at('/es'); await r.waitForSelector('.day .vt'); await r.waitForSelector('.mine .cb'); assert.deepEqual(r.errors, []); await r.context().close(); return p
  }],
  ['sin internet: descargar una Biblia, cortar la red y abrir lo que no se había visto', async () => {
    const p = await page({ serviceWorkers: 'allow' }, none); await p.at('/biblia/juan/1'); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForSelector('.half .v')
    await p.click('.pill.thin'); await p.click('.dlg >> text=Usar sin internet'); await p.click('[aria-label="Descargar: Reina-Valera 1909"]'); await p.waitForSelector('[aria-label="Borrar: Reina-Valera 1909"], [aria-label="Eliminar: Reina-Valera 1909"]', { timeout: 45000 })
    await p.context().setOffline(true)
    for (const [path, sel] of [['/biblia/job/3', '.half .v[data-c="3"]'], ['/biblia/apocalipsis/22', '.half .v'], ['/planes', '.pl-g .card'], ['/mapas/exodo', '.mp canvas'], ['/arbol?persona=moses', '.tr-i >> text=Séfora'], ['/linea-de-tiempo', '.tl-b']]) { await p.goto(U + path); await p.waitForSelector(sel, { timeout: 8000 }) }
    await p.keyboard.press('/'); await p.goto(U + '/biblia/juan/3'); await p.waitForSelector('.half .v'); await p.keyboard.press('/'); await p.fill('.find input', 'de tal manera amó'); await p.waitForSelector('.hits >> text=Juan 3:16', { timeout: 8000 }); await p.context().setOffline(false); return p
  }],
  ['planes: empezar, leer desde el inicio, marcar en la Biblia, atrasarse y ponerse al día', async () => {
    const p = await page({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }, none); await p.at('/planes'); await p.tap('.pl-g >> text=Los evangelios en un mes'); const back = await p.evaluate(() => { const d = new Date(Date.now() - 3 * 864e5); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-') })
    await p.fill('.dlg input[type=date]', back); await p.tap('.dlg >> text="Empezar"'); await p.waitForURL('**/planes/*'); await p.waitForSelector('text=3 días de atraso'); await p.tap('text=Seguir desde hoy'); await p.waitForSelector('text=al día')
    await p.at('/'); await p.waitForSelector('.pl-t >> text=Día 1 de 30'); await p.tap('.pl-t .pl-r a >> nth=0'); await p.waitForURL('**/biblia/mateo/1'); const mark = p.locator('.pl-m'); for (let i = 0; i < 8 && !(await mark.count()); i++) { await p.tap('text=Capítulo siguiente'); await p.waitForTimeout(250) }
    await mark.tap(); await p.waitForSelector('text=Leído: Mateo'); await p.at('/'); await p.waitForSelector('.pl-t >> text=Día 2 de 30')
    await p.tap('.pl-t h2 a'); await p.waitForSelector('text=1 de 30 días'); await p.tap('text=Recordarme'); const url = new URL(await p.getAttribute('.dlg a:has-text("Google Calendar")', 'href')); assert.equal(url.origin, 'https://calendar.google.com'); assert.match(url.searchParams.get('recur'), /^RRULE:FREQ=DAILY;COUNT=29/)
    const [file] = await Promise.all([p.waitForEvent('download'), p.tap('.dlg >> text=/\\.ics/')]); assert.match(file.suggestedFilename(), /\.ics$/); await p.reload(); await p.waitForSelector('text=1 de 30 días'); return p
  }],
  ['grupos: crear, invitar, conversar y seguir juntos un plan', async () => {
    const p = await page({}, none); await p.at('/grupos'); await p.login(`Guía ${run}`); await p.goto(U + '/grupos'); await p.click('text=Crear grupo'); await p.fill('.dlg input', `Célula ${run}`); await p.click('.dlg form button >> text=Crear'); await p.waitForURL('**/grupo/*')
    await p.waitForSelector('.dlg input[readonly]') /* al crearlo se ofrece invitar */; const link = await p.inputValue('.dlg input[readonly]'); await p.click('.dlg-x'); await p.fill('.gr-t textarea', 'Lean Juan 3:16 para el viernes'); await p.click('.gr-t >> text=Enviar'); await p.waitForSelector('.gr-t .cm a.ref')
    await p.click('[role=radio] >> text=Lectura'); await p.click('.pl-g >> text=Siete días con Jesús'); await p.click('.dlg >> text="Empezar"'); await p.waitForSelector('.gr-m')
    const q = await page({}, none), path = new URL(link).pathname; await q.at(path); await q.waitForSelector(`h1 >> text=Célula ${run}`); await q.login(`Resto ${run}`); await q.goto(U + path); await q.click('text="Unirme"'); await q.waitForURL('**/grupo/*'); await q.waitForSelector('text=para el viernes')
    await q.click('[role=radio] >> text=Lectura'); await q.click('.pl-r [role=checkbox] >> nth=0'); await q.waitForTimeout(900); await p.reload(); await p.click('[role=radio] >> text=Lectura'); await p.waitForSelector('.gr-m >> text=leyó hoy')
    const r = await page({}, none); await r.at(new URL(p.url()).pathname); await r.waitForTimeout(500); assert.equal(await r.locator('text=para el viernes').count(), 0); await r.context().close()
    assert.deepEqual(q.errors, []); await q.context().close(); await p.click('[role=radio] >> text=Miembros'); await p.click('text=Eliminar grupo'); await p.click('dialog .btn.danger'); await p.waitForURL('**/grupos'); return p
  }],
  ['mapas: los cuatro viajes de Pablo juntos, cada uno con su dirección, y las direcciones de antes', async () => {
    const p = await page({}, none), at = () => p.evaluate(() => decodeURIComponent(location.pathname + location.search)), back = async () => (await p.textContent('.backto button >> nth=0')).trim()
    await p.at('/mapas'); await p.click('.mp-l >> text="Viajes de Pablo"'); await p.waitForURL('**/mapas/viajes-de-pablo'); await p.waitForSelector('.mp-i >> text=Hechos 13-14'); assert.equal(await p.locator('.mp-n').count(), 0); assert.equal(await p.locator('.mp-i .mp-l a').count(), 4)
    await p.click('.mp-l >> text=El viaje de Pablo a Roma'); await p.waitForURL('**/mapas/viaje-de-pablo-a-roma'); await p.click('.mp-o button >> text=Malta'); await p.waitForURL('**parada=9'); await p.click('.mp-o .on a.ref >> nth=0'); await p.waitForSelector('.tip .btn, .half .v'); if (await p.locator('.tip .btn').count()) await p.click('.tip .btn'); await p.waitForSelector('.half .v'); assert.equal(await back(), 'Volver a «El viaje de Pablo a Roma»')
    await p.click('.backto button >> nth=0'); await p.waitForSelector('.mp-o .on >> text=Malta'); assert.equal(await at(), '/mapas/viaje-de-pablo-a-roma?parada=9'); await p.click('.mp-i .chips >> text=Los cuatro juntos'); await p.waitForURL('**/viajes-de-pablo')
    await p.goto(U + '/mapas?ruta=pablo-1&parada=4'); await p.waitForSelector('.mp-o .on >> text=Pafos'); assert.equal(await at(), '/mapas/primer-viaje-de-pablo?parada=4'); await p.goto(U + '/mapas/no-existe'); await p.waitForSelector('.mp-l'); assert.equal(await at(), '/mapas'); return p
  }],
  ['buscadores: cada página conserva su idioma, título y dirección al abrirse la aplicación', async () => {
    // Google abre las páginas con un navegador en inglés y sin nada guardado
    let p; for (const [path, h1, words] of [['/mapas', 'Mapa de la Biblia', /^Mapa de la Biblia: /], ['/mapas/viajes-de-pablo', 'Viajes de Pablo', /^Viajes de Pablo: mapa/], ['/en/mapas/viajes-de-pablo', 'Paul’s journeys', /^Paul’s missionary journeys/], ['/arbol', 'Árbol de la Vida', /^Árbol genealógico de la Biblia/], ['/evangelios/98', '', /Evangelios en paralelo/], ['/en/apocalipsis/13', '', /^Revelation 13/], ['/comunidad', '', /^Comunidad bíblica/]]) {
      await p?.context().close(); p = await page({ locale: 'en-US' }); const raw = await (await fetch(U + path)).text(); await p.goto(U + path); await p.waitForSelector('main h1')
      if (h1) { await p.waitForSelector(`main h1 >> text=${h1}`); assert.equal(await p.locator('main h1').count(), 1, path) }
      const title = raw.match(/<title>(.*?)<\/title>/)[1]; assert.match(title, words); await p.waitForFunction((t) => document.title === t, title, { timeout: 5000 }).catch(async () => assert.equal(await p.title(), title))
      assert.equal(await p.evaluate(() => new URL(document.querySelector('link[rel=canonical]').href).pathname), path); assert.equal(await p.locator('meta[name=robots]').count(), 0); assert.ok(raw.includes('google-site-verification')); assert.deepEqual(p.errors, [])
    }
    return p
  }],
  ['mapas: buscar un lugar, tocarlo, ver sus versículos y seguir un recorrido', async () => {
    const p = await page({}, none); await p.at('/mapas'); await p.waitForSelector('.mp canvas'); await p.waitForTimeout(700)
    const inks = () => p.evaluate(() => { const c = document.querySelector('.mp canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 4 * 97) s.add((d[i] >> 3) * 1024 + (d[i + 1] >> 3) * 32 + (d[i + 2] >> 3)); return s.size }); assert.ok(await inks() > 25, 'el mapa se dibuja con relieve')
    await p.fill('.mp input', 'belen'); await p.click('.mp-l a >> nth=0'); await p.waitForURL('**/mapas?lugar=bethlehem-1'); await p.waitForSelector('.mp-i h1 >> text=Belén'); await p.click('.mp-b summary >> text=Miqueas'); await p.waitForSelector('.mp-b a.ref >> text=Miqueas 5:2')
    const box = await p.locator('.mp canvas').boundingBox(), mid = [box.x + box.width / 2, box.y + box.height / 2]; await p.mouse.click(box.x + 40, box.y + box.height / 2); await p.waitForURL((u) => !u.search); await p.waitForTimeout(400); await p.mouse.click(...mid); await p.waitForURL('**/mapas?lugar=bethlehem-1')
    await p.goto(U + '/mapas'); await p.click('.mp-l >> text=Primer viaje de Pablo'); await p.waitForURL('**/mapas/primer-viaje-de-pablo'); await p.click('[aria-label="Parada siguiente"]'); await p.waitForURL('**parada=2'); assert.equal((await p.textContent('.mp-o .on b')).trim(), 'Seleucia'); await p.click('.mp-o button >> text=Pafos'); await p.waitForURL('**parada=4')
    await p.focus('.mp canvas'); for (const k of ['+', 'ArrowLeft', '-']) await p.keyboard.press(k); await p.click('[aria-label="Agrandar el mapa"]'); await p.waitForTimeout(200); assert.ok((await p.locator('.mp canvas').boundingBox()).width > 1300)
    await p.at('/biblia/hechos/13/13'); await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Referencias'); await p.click('.study .chips a >> text=Perge'); await p.waitForURL('**/mapas?lugar=perga'); return p
  }],
  ['árbol: crecer, buscar, tocar a una persona, cerrar su familia y seguir el linaje', async () => {
    const p = await page({ colorScheme: 'light' }); await p.at('/arbol'); await p.waitForSelector('.tr canvas'); await p.waitForSelector('.tr-s.on', { timeout: 9000 })
    await p.fill('.tr input', 'betsabe'); await p.click('.mp-l a >> nth=0'); await p.waitForURL('**persona=bathsheba'); await p.click('.tr-i .tr-a a >> nth=0', { trial: true }); await p.click('.tr-i .chips >> text=Salomón'); await p.waitForURL('**persona=solomon'); await p.waitForSelector('.tr-i >> text=según Mateo'); await p.waitForTimeout(1300)
    // Salomón queda en el centro del lienzo: con el dedo o el ratón se elige a quien está justo encima
    const box = await p.locator('.tr canvas').boundingBox(), mid = [box.x + box.width / 2, box.y + box.height / 2]; await p.mouse.click(box.x + 60, box.y + 60); await p.waitForFunction(() => !new URL(location.href).searchParams.get('persona')?.includes('solomon')); await p.goto(U + '/arbol?persona=solomon'); await p.waitForTimeout(1300)
    await p.click('[aria-label="Hacia Jesús"]'); await p.waitForURL('**persona=rehoboam'); await p.waitForTimeout(900); await p.focus('.tr canvas'); await p.keyboard.press('ArrowDown'); await p.waitForURL('**persona=solomon'); await p.waitForTimeout(900); await p.mouse.click(mid[0], mid[1] + 24); await p.waitForTimeout(500); assert.match(p.url(), /persona=solomon/)
    await p.goto(U + '/arbol?persona=levi'); await p.click('text=Cerrar su familia'); await p.waitForSelector('text=Abrir su familia'); await p.fill('.tr input', 'sefora'); await p.click('.mp-l a >> nth=0'); await p.waitForSelector('.tr-i h2 >> text=Séfora'); await p.click('.tr-i .chips >> text=Moisés'); await p.waitForURL('**persona=moses')
    await p.goto(U + '/arbol?persona=matthat-luk-3-24'); await p.waitForSelector('.tr-i >> text=según Lucas'); await p.click('[aria-label="Hacia Jesús"]'); await p.waitForURL('**persona=heli'); await p.click('[aria-label="Hacia Jesús"]'); await p.waitForURL('**persona=jesus'); await p.waitForSelector('.tr-p >> text=Génesis 3:15'); await p.click('.tr-d summary'); await p.waitForSelector('.tr-d >> text=Julio Africano')
    await p.at('/biblia/rut/4/13'); await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Referencias'); await p.click('.study .chips a >> text=Booz'); await p.waitForURL('**/arbol?persona=boaz'); return p
  }],
  ['árbol: en el celular, el recorrido sube solo por el linaje y se puede detener', async () => {
    const p = await page({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }); const seen = () => { const h = document.querySelector('.tr-i h2'), r = h.getBoundingClientRect(); return r.top < 200 && document.elementFromPoint(r.x + 5, r.y + r.height / 2) === h }
    await p.at('/arbol'); await p.tap('.tr-go'); await p.waitForSelector('.tr-c >> text=Set', { timeout: 8000 }); await p.tap('[aria-label="Detener"]'); await p.waitForURL('**persona=*'); await p.tap('.tr-t'); await p.waitForFunction(seen); await p.goto(U + '/arbol?persona=moses'); await p.tap('.tr-n'); await p.waitForFunction(seen)
    // Los resultados salen a la vista, encima del dibujo, también en los mapas
    for (const [path, q] of [['/arbol', 'maria'], ['/mapas', 'belen']]) { await p.goto(U + path); await p.fill('.mp input', q); await p.waitForFunction(() => { const x = document.querySelector('.mp-f a'), r = x?.getBoundingClientRect(); return r && x.contains(document.elementFromPoint(r.x + 30, r.y + r.height / 2)) }) }
    return p
  }],
  ['volver: del mapa a la Biblia, de cita en cita y de regreso, todo como se dejó', async () => {
    const p = await page({}, none), back = () => p.textContent('.backto span'), pane = () => p.evaluate(() => document.querySelector('.mp-p').scrollTop)
    await p.at('/mapas?lugar=jerusalem'); await p.click('.mp-b summary >> text=Isaías'); const r = p.locator('.mp-b details[open] a.ref').nth(25); await r.scrollIntoViewIfNeeded(); const y = await pane(); assert.ok(y > 300)
    await r.click(); await p.waitForSelector('.half .v'); assert.equal(await back(), 'Volver a Jerusalén'); await p.click('.bar >> text=Estudiar'); await p.click('.tabs >> text=Referencias'); await p.click('.study .xr a.ref >> nth=0'); await p.waitForFunction(() => /Isaías/.test(document.querySelector('.backto span')?.textContent)); const at = p.url()
    await p.click('.backto button >> nth=0'); await p.waitForFunction(() => /Jerusalén/.test(document.querySelector('.backto span')?.textContent)); assert.notEqual(p.url(), at); await p.waitForSelector('.study .tabs [aria-selected=true] >> text=Referencias')
    await p.reload(); await p.waitForSelector('.half .v'); assert.equal(await back(), 'Volver a Jerusalén', 'sigue al recargar'); await p.click('.backto button >> nth=0'); await p.waitForURL('**/mapas?lugar=jerusalem'); await p.waitForFunction((y) => Math.abs((document.querySelector('.mp-p')?.scrollTop ?? 0) - y) < 4, y); assert.equal(await p.locator('.mp-b details[open]').count(), 1); assert.equal(await p.locator('.backto').count(), 0)
    // La ficha de la línea de tiempo sigue abierta, y la ✕ quita el botón sin moverse
    await p.goto(U + '/linea-de-tiempo'); await p.click('.tl-b >> nth=6'); await p.click('.dlg a.ref >> nth=0'); await p.waitForSelector('.half .v'); assert.equal(await back(), 'Volver a la línea de tiempo'); await p.click('.backto button >> nth=0'); await p.waitForSelector('.dlg a.ref')
    await p.goto(U + '/arbol'); await p.click('.tr-d summary'); await p.click('.tr-d a.ref >> nth=0'); await p.waitForSelector('.half .v'); assert.equal(await back(), 'Volver al Árbol de la Vida'); await p.click('.backto .icon'); await p.waitForSelector('.backto', { state: 'detached' }); assert.match(p.url(), /biblia/); return p
  }],
  ['volver en el celular: del estudio al árbol y a la misma altura; las pestañas se retoman', async () => {
    const p = await page({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }, none), top = () => p.evaluate(() => scrollY)
    for (const x of await p.at('/').then(() => p.locator('.nav.bottom a').all())) { const s = x.locator('span'), a = await x.boundingBox(), z = await s.boundingBox(); assert.ok(z.width <= a.width + 1, 'etiqueta más ancha que su pestaña') }
    await p.at('/biblia/hechos/13/13'); await p.tap('.bar >> text=Estudiar'); await p.tap('.tabs >> text=Referencias'); await p.waitForSelector('.study .chips a >> text=Perge'); await p.waitForTimeout(500); const y = await top(); await p.tap('.study .chips a >> text=Perge'); await p.waitForURL('**lugar=perga'); assert.match(await p.textContent('.backto'), /Hechos 13:13/)
    await p.tap('.nav.bottom >> text=Árbol'); await p.waitForSelector('.tr canvas'); assert.equal(await p.locator('.backto').count(), 0, 'las pestañas empiezan de nuevo'); await p.tap('.nav.bottom >> text=Mapas'); await p.waitForURL('**lugar=perga'); await p.tap('.nav.bottom >> text=Mapas'); await p.waitForURL('**/mapas')
    await p.goBack(); await p.goBack(); await p.goBack(); await p.waitForURL('**lugar=perga'); await p.tap('.backto button >> nth=0'); await p.waitForSelector('.study .chips a >> text=Perge'); await p.waitForFunction((y) => Math.abs(scrollY - y) < 60, y)
    // Al leer hacia abajo el botón se recoge, y sigue llevando de vuelta
    await p.goto(U + '/arbol?persona=moses'); await p.tap('.tr-n'); await p.tap('.mp-b summary >> text=Deuteronomio'); const r = p.locator('.mp-b details[open] a.ref').nth(6); await r.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); const h = await top(); await r.tap(); await p.tap('.tip .btn'); await p.waitForSelector('.scr .v'); await p.tap('.bar > .icon')
    await p.evaluate(() => { dispatchEvent(new Event('touchmove')); scrollBy(0, 400) }); await p.waitForSelector('.backto.small'); await p.tap('.backto button >> nth=0'); await p.waitForURL('**persona=moses'); await p.waitForFunction((h) => Math.abs(scrollY - h) < 4 && document.querySelector('.mp-b details[open]'), h); return p
  }],
  ['volver: desde el inicio, la comunidad, las posturas y un cuaderno', async () => {
    const p = await page({}, none); await p.at('/'); const to = async (text) => { await p.waitForSelector('.half .v'); assert.match(await p.textContent('.backto span'), text); await p.click('.backto button >> nth=0') }
    await p.click('.day a.ref, .day-r a >> nth=0'); await to(/Volver a Inicio/); await p.waitForSelector('.day'); await p.login('Lector' + run); await p.goto(U + '/comunidad'); await p.waitForSelector('main a.ref, .empty')
    if (await p.locator('main a.ref').count()) { await p.click('main a.ref >> nth=0'); await to(/Volver a Comunidad/); await p.waitForURL('**/comunidad') }
    await p.goto(U + '/posturas'); await p.click('main a[href*="/posturas/"] >> nth=0'); await p.click('main a.ref >> nth=0'); await to(/Volver a «/); await p.waitForURL('**/posturas/*')
    await p.goto(U + '/mi-estudio'); await p.fill('main input', 'La gracia'); await p.keyboard.press('Enter'); await p.waitForURL('**/cuaderno/*'); const nb = p.url(); await p.goto(U + '/biblia/efesios/2/8'); await p.click('.bar >> text=Estudiar'); await p.click('.study >> text=Cuaderno'); await p.click('dialog >> text=La gracia'); await p.goto(nb); await p.click('main a.ref >> nth=0'); await to(/Volver a «La gracia»/); await p.waitForURL(nb); return p
  }],
  ['dirección inexistente', async () => { const p = await page({}, none); await p.at('/nada'); await p.waitForSelector('text=Esta página no existe'); return p }],
]
const only = process.argv[2]
const chosen = parts.filter(([n]) => !only || n.includes(only)), heavy = ([n]) => n.startsWith('sin internet'), queue = chosen.filter((x) => !heavy(x))
await Promise.all(Array.from({ length: 4 }, async () => { for (let x; (x = queue.shift());) await test(...x) }))
for (const x of chosen.filter(heavy)) await test(...x) // descarga una Biblia entera: a la vez que las demás, las frenaría
await b.close()
console.log(`${ok} recorridos correctos`)

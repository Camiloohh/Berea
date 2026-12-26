// Convierte los textos originales, las versiones, las referencias cruzadas y el diccionario en JSON compacto.
// Entrada: data/raw/... (ver README)   Salida: public/bible/...
import { readFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { BOOKS } from '../shared/books.ts'
import { COM_PACK, IL_PACK, OWN_FILE, PACK, VERSIONS } from '../shared/versions.ts'
import { parseBook, plain, PUA } from './usfm.mjs'
import { remap } from './remap.mjs'
import { asBook, readOriginal } from './original.mjs'
import { readLexicon } from './lexicon.mjs'
import { readAbbott } from './abbott.mjs'
import { readBdb } from './bdb.mjs'
import { readCommentaries } from './commentary.mjs'
import { mainCode } from '../shared/grammar.ts'
import { makePacks } from './packs.mjs'
import { readGlosses } from './glosses.mjs'
import { verb, whole } from './derivation.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const RAW = join(ROOT, 'data/raw')
const OUT = join(ROOT, 'public/bible')

// Carpeta de origen y rarezas de cada archivo. `map`: numera distinto y hay que recolocarla.
const poetry = (t) => t.replace(/[\[\]]/g, '')
const oldNum = (t) => t.replace(/\([A-Z]?0*\d+[-:]\d+-?\) ?/g, '') // «(H24-1)», «(51:2)»: la otra numeración, dentro del texto
const tidy = (t) => { // corchetes sueltos o vacíos, y restos de edición
  t = t.replace(/\[\[|\]\]|\[ *\]|[{}*]/g, '')
  return (t.match(/\[/g)?.length ?? 0) === (t.match(/\]/g)?.length ?? 0) ? t : t.replace(/[\[\]]/g, '')
}
// El archivo de la Reina-Valera pegó al final de cada capítulo los versículos que no cabían en otra numeración
const GLUED = [
  ['NUM', 13, 33, 'También vimos allí gigantes'], ['NUM', 30, 16, 'Estas son las ordenanzas'], ['1SA', 24, 22, 'Entonces David juró'], ['2SA', 20, 25, 'é Ira Jaireo'], ['1KI', 22, 53, 'Porque sirvió á Baal'],
  ['JOB', 39, 30, 'Ella habita', 'Desde allí acecha', 'Sus pollos', 'A más de eso', '¿Es sabiduría', 'Y respondió Job', 'He aquí que yo soy vil', 'Una vez hablé'],
  ['HOS', 12, 14, 'Enojado ha Ephraim'], ['JON', 2, 10, 'Y mandó Jehová al pez'], ['ACT', 19, 40, 'Y habiendo dicho esto'],
]
function unglue(books) {
  for (const [code, c, v, ...starts] of GLUED) {
    const book = books[BOOKS.findIndex((x) => x.code === code)], ch = book.chapters[c - 1], st = book.strongs[c - 1]
    starts.forEach((q, i) => {
      const t = ch[v + i - 1], at = t.indexOf(q); if (at < 1) throw new Error(`No se encontró «${q}» en ${code} ${c}:${v + i}`)
      const flat = t.slice(0, at).replace(PUA, '').length, all = st[v + i - 1] ?? []
      ch[v + i - 1] = t.slice(0, at).trimEnd(); ch[v + i] = t.slice(at)
      st[v + i - 1] = all.filter((x) => x[0] < flat); st[v + i] = all.filter((x) => x[0] >= flat).map(([a, ...x]) => [a - flat, ...x])
    })
  }
  return books
}
const SRC = {
  rv1909: { dir: 'rv1909', strong: 'es', map: 1 }, kjv: { dir: 'kjv', strong: 'en' }, vbl: { dir: 'vbl' }, bsb: { dir: 'bsb' },
  nbv: { dir: 'spaonbv' }, pdt: { dir: 'spapddpt' }, sen: { dir: 'spabes' }, web: { dir: 'engwebp' }, asv: { dir: 'eng-asv' }, ylt: { dir: 'engylt' }, gnv: { dir: 'enggnv', map: 1 },
  blv: { dir: 'porbr2018', pre: (s) => s.replace(/\\rq [\s\S]*?\\rq\*/g, '') }, nbp: { dir: 'poronbv' }, lsg: { dir: 'fraLSG', map: 1 },
  lut: { dir: 'deu1912', clean: (t) => t.replace(/\[\d+:\d+\] ?/g, '') }, riv: { dir: 'ita1927', clean: oldNum },
  vul: { dir: 'latVUC', map: 1, lxx: true, vulgate: true, notes: false, clean: poetry },
  nld: { dir: 'nld', clean: oldNum },
  bkr: { dir: 'ces1613', map: 1 }, syn: { dir: 'russyn', map: 1, lxx: true }, ukr: { dir: 'ukr1871', map: 1 },
  cus: { dir: 'cmn-cu89s' }, cut: { dir: 'cmn-cu89t' }, svd: { dir: 'arb-vd' },
  heb: { dir: 'heb', clean: (t) => t.replace(/\[ ?\([IV]* ?[A-Z][a-z]+ \d+:\d+\) ?/g, '').replace(/\d+-\d+(?=\[)/g, '').replace(/ ?[\[\]] ?/g, ' ') },
  opv: { dir: 'pesOPV', map: 1 }, irv: { dir: 'hin2017', clean: (t) => t.replace(/ ?\([^()]*\d+:\d+[^()]*\)/g, '') },
  vie: { dir: 'vie1934', clean: oldNum }, tgl: { dir: 'tglulb' }, swa: { dir: 'swhonen' },
  hat: { dir: 'hat', clean: oldNum },
}
rmSync(OUT, { recursive: true, force: true })
// Son miles de archivos pequeños: se escriben en paralelo, creando cada carpeta una sola vez
const jobs = [], dirs = new Set()
const write = (p, data) => {
  const f = join(OUT, p), d = dirname(f)
  if (!dirs.has(d)) { mkdirSync(d, { recursive: true }); dirs.add(d) }
  jobs.push(writeFile(f, typeof data === 'string' ? data : JSON.stringify(data)))
}
const load = (id) => {
  const s = SRC[id], dir = join(RAW, s.dir, 'x'), files = readdirSync(dir).filter((f) => f.endsWith('.usfm'))
  const books = BOOKS.map((b) => {
    const f = files.find((x) => x.slice(3, 6) === b.code); if (!f) throw new Error(`Falta ${b.code} en ${id}`)
    let src = readFileSync(join(dir, f), 'utf8'); if (s.pre) src = s.pre(src)
    const book = parseBook(src, { withStrong: !!s.strong, clean: (t) => tidy(s.clean ? s.clean(t) : t) })
    if (s.notes === false) { book.notes = []; for (const c of book.chapters) c?.forEach((t, i) => { c[i] = t?.replace(/\uE007/g, '') }) }
    return book
  })
  return id === 'rv1909' ? unglue(books) : books
}
// La King James marca la numeración común: largo de cada versículo
const KJV = load('kjv')
const REF = KJV.map((b) => b.chapters.map((c) => Array.from(c, (t) => plain(t ?? '').length)))

// ---- versiones ----
const LEAD = { // «de Dios», «á Dios» y «Dios» son la misma palabra
  es: /^(?:y|e|o|de|del|á|a|al|el|la|los|las|lo|un|una|en|con|por|para|que|es|son|se|me|te|le|les|su|sus|tu|tus|mi|mis|no|como|sobre|entre|este|esta|aquel)\s+(?=.{3})/i,
  en: /^(?:and|or|of|to|the|a|an|in|with|by|for|that|is|are|his|her|my|thy|your|their|our|from|on|unto|be|shall|will|he|they|it)\s+(?=.{3})/i,
}
const core = (w, lang) => { w = w.replace(/\s+/g, ' ').trim(); for (let i = 0; i < 4 && LEAD[lang].test(w); i++) w = w.replace(LEAD[lang], ''); return w }
const conc = new Map() // strong -> { es: Map, en: Map }
const inVerse = new Map() // «b.c.v.strong» -> frases de la Reina-Valera en ese versículo
const stats = [], problems = []
/** Ajusta un libro a los versículos de la numeración común: lo que sobra se une al último. */
const fit = (book, b, id) => {
  const ref = REF[b - 1]
  if (book.chapters.length !== ref.length) problems.push(`${id} ${BOOKS[b - 1].code}: ${book.chapters.length} capítulos`)
  book.chapters = ref.map((r, i) => {
    const c = Array.from(book.chapters[i] ?? [], (t) => t ?? '')
    if (b === 45 && i === 13 && c.length > 23) { // la doxología de Romanos, en el capítulo 14 o al final
      const d = c.splice(23); if (!d.some((_, k) => book.chapters[15][24 + k])) d.forEach((t, k) => { book.chapters[15][24 + k] = t })
    }
    if (c.length > r.length) { const extra = c.splice(r.length).filter(Boolean); if (extra.length) c[r.length - 1] = [c[r.length - 1], ...extra].filter(Boolean).join(' ') }
    while (c.length < r.length) c.push('')
    return c
  })
  book.heads = ref.map((r, i) => (book.heads[i] ?? []).map(([v, ...h]) => [Math.min(v, r.length), ...h]))
  return book
}
function emit(id, books) {
  const search = []; let verses = 0, longest = 0
  books.forEach((book, bi) => {
    const b = bi + 1, { chapters, heads, notes } = book
    const flat = chapters.map((c) => c.map((t) => plain(t)))
    // Un versículo unido al anterior (3-5) guarda el número donde está su texto
    flat.forEach((c, ci) => { for (const [v, to] of Object.entries(book.joins?.[ci] ?? {})) if (!c[v - 1] && c[to - 1]) c[v - 1] = +to })
    for (let k = 0; k * PACK < flat.length; k++) write(`${id}/c/${b}-${k}.json`, flat.slice(k * PACK, (k + 1) * PACK))
    flat.forEach((c, ci) => c.forEach((t, vi) => { if (t && typeof t === 'string') { verses++; longest = Math.max(longest, t.length); search.push(`${b}.${ci + 1}.${vi + 1}\t${t}`) } }))
    const joins = book.joins?.map((x, ci) => (x && Object.keys(x).length ? Object.fromEntries(Object.entries(x).filter(([v]) => typeof flat[ci][v - 1] === 'number')) : 0))
    write(`${id}/${b}.json`, { c: chapters, h: heads.map((x) => x ?? []), f: Array.from({ length: chapters.length }, (_, i) => notes[i] || 0), ...(joins?.some(Boolean) ? { j: joins } : {}) })
  })
  write(`${id}/search.txt`, search.join('\n'))
  stats.push([id, verses, longest])
}
for (const { id } of VERSIONS) {
  const s = SRC[id]; if (!s) continue // el original se genera aparte
  const books = (id === 'kjv' ? KJV : load(id)).map((book, i) => {
    const b = i + 1
    if (s.map) {
      const r = remap(book, REF[i], { b, lxx: s.lxx, vulgate: s.vulgate })
      return r
    }
    return fit(book, b, id)
  })
  if (s.strong) books.forEach(({ chapters, strongs }, bi) => {
    write(`${id}/s${bi + 1}.json`, chapters.map((c, ci) => Array.from(c, (_, v) => (strongs[ci]?.[v] ?? []).flat())))
    chapters.forEach((c, ci) => c.forEach((t, v) => strongs[ci]?.[v]?.forEach(([at, len, n]) => {
      let e = conc.get(n); if (!e) conc.set(n, (e = { es: new Map(), en: new Map() }))
      const w = core(t.replace(PUA, '').slice(at, at + len), s.strong), k = w.toLowerCase()
      if (!e[s.strong].has(k)) e[s.strong].set(k, new Map())
      const forms = e[s.strong].get(k); forms.set(w, (forms.get(w) ?? 0) + 1)
      if (s.strong === 'es' && bi < 39) { const key = `${bi + 1}.${ci + 1}.${v + 1}.${n}`; if (!inVerse.has(key)) inVerse.set(key, []); inVerse.get(key).push(w) }
    })))
  })
  emit(id, books)
}

// ---- original, romanización y lectura palabra por palabra ----
const top = (m) => [...m.values()].map((forms) => { // la forma más usada: así «Dios» conserva su mayúscula y «EN» no
  const f = [...forms].sort((a, z) => z[1] - a[1]); return [f[0][0], f.reduce((n, x) => n + x[1], 0)]
}).sort((a, z) => z[1] - a[1]).slice(0, 12)
const renders = new Map([...conc].map(([s, e]) => [s, { es: top(e.es), en: top(e.en) }]))
const original = readOriginal(RAW, BOOKS)
const used = new Map(); for (const b of original) for (const c of b) for (const v of c) for (const w of v ?? []) used.set(w.full, (used.get(w.full) ?? 0) + 1)
const usual = new Map(); for (const e of conc.values()) for (const [k, forms] of e.es) { const f = [...forms].sort((a, z) => z[1] - a[1]).find(([w]) => w !== w.toUpperCase()); if (f) usual.set(k, f[0]) }
const calm = (w) => (w.length > 1 && w === w.toUpperCase() ? usual.get(w.toLowerCase()) ?? w.toLowerCase() : w)
const lex = readLexicon(RAW, used), mine = readGlosses(readFileSync(join(ROOT, 'data/gloss-es.txt'), 'utf8'))
for (const [id, k] of [['orig', 'o'], ['roman', 'r']]) emit(id, original.map((book, i) => fit(asBook(book, k, i + 1), i + 1, id)))
const seen = new Map(), nt = new Map() // apariciones de cada palabra; traducciones al español en el NT
const BARE = /^[\s.,;··?!’'"()\[\]¶—]+|[\s.,;··?!"()\[\]¶—׃־]+$/g
/** Apunta dónde aparece una palabra y en qué forma. `other`: solo en otras ediciones griegas. */
const note = (w, at, b, other) => {
  if (!seen.has(w.s)) seen.set(w.s, { n: 0, forms: new Map(), at: [] })
  const e = seen.get(w.s), m = mainCode(w.m, b > 39), o = w.o.replace(BARE, ''), k = o + m + (other ? '+' : '')
  if (!e.forms.has(k)) e.forms.set(k, [o, m, ...(other ? [1] : [])])
  if (!other) e.n++
  e.at.push([at, [...e.forms.keys()].indexOf(k)])
}
original.forEach((book, bi) => {
  const b = bi + 1, chapters = book.map((c, ci) => Array.from({ length: Math.max(0, c.length - 1) }, (_, i) => {
    const ws = c[i + 1] ?? [], used = new Map()
    if (i === 0) for (const w of c[0] ?? []) if (w.s) note(w, b * 1e6 + (ci + 1) * 1000, b) // título del salmo
    return ws.flatMap((w) => {
      let es = w.es ?? ''
      if (w.s) {
        note(w, b * 1e6 + (ci + 1) * 1000 + i + 1, b)
        if (b < 40) { const l = inVerse.get(`${b}.${ci + 1}.${i + 1}.${w.s}`), n = used.get(w.s) ?? 0; used.set(w.s, n + 1); es = w.s === 'H853' ? '' : l?.[n] ?? mine.get(w.s)?.split(/[,;]/)[0] ?? renders.get(w.s)?.es[0]?.[0] ?? '' }
        else if (!es) es = mine.get(w.s)?.split(/[,;]/)[0] ?? ''
        else { const x = core(es.replace(/[¿?¡!.,;:«»()\[\]]/g, ''), 'es').toLowerCase(); if (x) { if (!nt.has(w.s)) nt.set(w.s, new Map()); const m = nt.get(w.s); m.set(x, (m.get(x) ?? 0) + 1) } }
      }
      return [w.o, w.r, w.s ? w.s.slice(1) : 0, w.es = calm(es), w.en]
    })
  }))
  book.forEach((c, ci) => c.forEach((ws, v) => ws?.extra?.forEach(([, w]) => { if (w.s) note(w, b * 1e6 + (ci + 1) * 1000 + v, b, true) })))
  for (let k = 0; k * IL_PACK < chapters.length; k++) write(`il/${b}-${k}.json`, chapters.slice(k * IL_PACK, (k + 1) * IL_PACK))
})

// ---- diccionario, en paquetes de 100 números ----
const gloss = (s) => { // sentido breve en cada idioma
  const e = lex.get(s), n = nt.get(s) && [...nt.get(s)].sort((a, z) => z[1] - a[1])[0]?.[0]
  const r = renders.get(s)?.es.filter(([w]) => w.split(' ').length < 4)[0]?.[0]
  const v = e?.v ? verb(e.g.replace(/^to /, '').replace(/\//g, ', ')) : null
  const name = /^[A-Z]/.test(e?.g ?? ''), es = (mine.get(s) ?? v ?? (e?.v ? r ?? n : n ?? r) ?? '').replace(/^ó /, '')
  return { es: name ? es.replace(/^\p{Ll}/u, (c) => c.toUpperCase()) : es, en: e?.g && e.g !== '—' ? e.g : renders.get(s)?.en[0]?.[0] ?? '' }
}
const kin = new Map() // raíz -> palabras que nacen de ella
for (const [s, e] of lex) for (const r of e.roots) if (r !== s && r[0] === s[0]) { if (!kin.has(r)) kin.set(r, []); kin.get(r).push(s) }
const token = (s, lang) => { const e = lex.get(s); return e ? `{${s}|${e.t}|${gloss(s)[lang]}}` : s }
const fill = (d, lang) => d?.replace(/\{([GH]\d+)\}/g, (_, s) => token(s, lang)) ?? null
const buckets = new Map()
let nd = 0
for (const [s, e] of lex) {
  const refs = seen.get(s); if (!refs && !e.k) continue
  const k = s[0] + Math.floor(+s.slice(1) / 100), g = gloss(s)
  // La familia: hermanas y descendientes con más apariciones
  const fam = [...new Set([...(kin.get(s) ?? []), ...e.roots.filter((x) => x[0] === s[0]).flatMap((x) => [x, ...((kin.get(x)?.length ?? 0) < 40 ? kin.get(x) ?? [] : [])])])].filter((x) => x !== s && seen.has(x) && !((kin.get(x)?.length ?? 0) > 60)).sort((a, z) => seen.get(z).n - seen.get(a).n).slice(0, 8)
  if (e.dx) nd++
  if (!buckets.has(k)) buckets.set(k, {})
  buckets.get(k)[s] = {
    l: e.l, t: e.t, g: [g.es, g.en], n: refs?.n ?? 0,
    d: [fill(whole(e.dx), 'es'), fill(whole(e.d) ?? '', 'en')], k: e.k, ...(fam.length ? { f: fam.map((x) => [x, lex.get(x).t, gloss(x).es, gloss(x).en]) } : {}),
  }
}
for (const [k, v] of buckets) write(`strong/${k}.json`, v)

// ---- concordancia: dónde aparece cada palabra y en qué forma ----
// f: formas [escrita, gramática, 1 si solo está en otras ediciones]. r: salto hasta el versículo siguiente y, en negativo, sus formas.
const bags = new Map()
for (const [s, e] of seen) {
  const r = []; let last = 0
  for (const [at, f] of e.at.sort((a, z) => a[0] - z[0])) { if (at !== last || !r.length) { r.push(at - last); last = at } r.push(-f - 1) }
  const x = { f: [...e.forms.values()], r }, k = s[0] + Math.floor(+s.slice(1) / 100)
  if (e.n >= OWN_FILE) { write(`conc/${s}.json`, { [s]: x }); continue }
  if (!bags.has(k)) bags.set(k, {}); bags.get(k)[s] = x
}
for (const [k, v] of bags) write(`conc/${k}.json`, v)

// ---- gramática de cada palabra y diferencias entre ediciones, en los mismos paquetes que la lectura palabra por palabra ----
// m: códigos; c: capítulo → versículo → número de código; v: versículo → [palabra, ediciones que la traen, otras lecturas];
// x: versículo → [tras cuántas palabras, ediciones, palabra, romanización, español, inglés, Strong, gramática]
const ALL = 'NA28+NA27+Tyn+SBL+WH+Treg+TR+Byz'
original.forEach((book, bi) => {
  for (let k = 0; k * IL_PACK < book.length; k++) {
    const m = new Map(), v = {}, x = {}, id = (code) => { if (!m.has(code)) m.set(code, m.size); return m.get(code) }
    const c = book.slice(k * IL_PACK, (k + 1) * IL_PACK).map((ch, j) => Array.from({ length: Math.max(0, ch.length - 1) }, (_, i) => {
      const ws = ch[i + 1] ?? [], at = `${k * IL_PACK + j + 1}.${i + 1}`
      const diff = ws.flatMap((w, n) => {
        if (bi < 39) return w.ketiv && w.ketiv !== w.o.replace(BARE, '') ? [[n, w.ketiv]] : []
        const alt = w.alt.map((a) => [a.o, a.r, gloss(a.s).es, a.en, a.m, a.eds, a.s])
        return w.eds !== ALL || alt.length ? [[n, w.eds, ...(alt.length ? [alt] : [])]] : []
      })
      if (diff.length) v[at] = diff
      if (ws.extra?.length) x[at] = ws.extra.map(([n, w]) => [n, w.eds, w.o, w.r, calm(w.es || gloss(w.s).es), w.en, w.s, w.m])
      return ws.map((w) => id(w.m))
    }))
    write(`gram/${bi + 1}-${k}.json`, { m: [...m.keys()], c, ...(Object.keys(v).length ? { v } : {}), ...(Object.keys(x).length ? { x } : {}) })
  }
})

// ---- diccionarios completos: griego (Abbott-Smith) y hebreo (Brown-Driver-Briggs) ----
const abbott = readAbbott(RAW, BOOKS, REF), bdb = readBdb(RAW, BOOKS, REF)
const pages = new Map()
// Marca de izquierda a derecha tras cada frase hebrea: sin ella, el número o la coma que sigue salta al otro lado
const ltr = (s) => s.replace(/[\u0590-\u05FF]+(?:[ ־][\u0590-\u05FF]+)*/g, '$&\u200E')
for (const [s, text] of [...abbott.words, ...bdb.words]) { if (!seen.has(s)) continue; const k = s[0] + Math.floor(+s.slice(1) / 100); if (!pages.has(k)) pages.set(k, {}); pages.get(k)[s] = ltr(text) }
for (const [k, v] of pages) write(`dict/${k}.json`, v)

// ---- orígenes escritos a mano (tests/data.test.ts comprueba sus citas) ----
const etym = { es: {}, en: {} }
for (const block of readFileSync(new URL('../data/etym.txt', import.meta.url), 'utf8').replace(/\r/g, '').split(/\n\s*\n/)) {
  const [head, es, en, ...rest] = block.split('\n').filter((l) => l && l[0] !== '#')
  if (!head) continue
  const s = head.split(' ')[0]
  if (!en || rest.length || !lex.has(s) || etym.es[s]) { problems.push(`etym.txt: revisa ${head}`); continue }
  etym.es[s] = es; etym.en[s] = en
}
write('etym/es.json', etym.es); write('etym/en.json', etym.en)

// ---- referencias cruzadas: hasta 12 por versículo, por votos ----
const osis = new Map(BOOKS.map((b) => [b.osis, b.n]))
const vid = (s) => { const [b, c, v] = s.split('.'); const n = osis.get(b); return n ? n * 1e6 + +c * 1000 + +v : 0 }
const xr = new Map()
for (const line of readFileSync(join(RAW, 'xref/x/cross_references.txt'), 'utf8').split('\n').slice(1)) {
  const [from, to, votes] = line.split('\t'); if (!to) continue
  const a = vid(from), [t1, t2] = to.split('-'); const s = vid(t1), e = t2 ? vid(t2) : s
  if (!a || !s || !e || +votes < 2) continue
  if (!xr.has(a)) xr.set(a, [])
  xr.get(a).push([+votes, s, e])
}
let nx = 0
const byBook = BOOKS.map(() => ({}))
for (const [a, list] of xr) {
  list.sort((x, y) => y[0] - x[0])
  const best = list.slice(0, 12); nx += best.length
  byBook[Math.floor(a / 1e6) - 1][a % 1e6] = best.map(([, s, e]) => (e > s ? [s, e] : s))
}
byBook.forEach((o, i) => write(`xref/${i + 1}.json`, o))
const com = readCommentaries(RAW, BOOKS, REF)
for (const { id, b, chapters } of com.out) for (let k = 0; k * COM_PACK[id] < BOOKS[b - 1].ch; k++) write(`com/${id}/${b}-${k}.json`, Array.from({ length: COM_PACK[id] }, (_, i) => chapters.get(k * COM_PACK[id] + i + 1) ?? 0))
await Promise.all(jobs)
await makePacks()
console.log(stats.map(([id, n, l]) => `${id} ${n}${l > 1500 ? ` (¡versículo de ${l} letras!)` : ''}`).join(' · '))
console.log(`Diccionarios: ${[...pages.values()].reduce((n, x) => n + Object.keys(x).length, 0)} palabras, ${abbott.links + bdb.links} citas enlazadas, ${abbott.plain + bdb.plain} sin enlazar`)
console.log('Comentarios:', Object.entries(com.stats).map(([id, s]) => `${id} ${s.n} notas (${s.cut} cortadas en la fuente, ${s.odd} descartadas)`).join(' · '))
console.log(`${jobs.length} archivos · ${lex.size} palabras (${nd} con origen en español) · ${nx} referencias`)
if (problems.length) console.log('Avisos:', problems.join(' · '))

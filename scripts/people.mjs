// Personas del Árbol de la Vida → src/study/tree (se guarda en el repositorio).
// El parentesco está en scripts/people.txt; los versículos de cada persona salen de los textos originales de
// STEP Bible (data/raw/step, CC BY 4.0), que distinguen a quienes se llaman igual. Uso: node scripts/people.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { BOOKS } from '../shared/books.ts'

const ROOT = join(import.meta.dirname, '..'), OUT = join(ROOT, 'src/study/tree')
const num = new Map(BOOKS.map((b) => [b.code.toLowerCase(), b.n]))
const vid = (r) => { const [b, c, v] = r.split('.'), n = num.get(b.toLowerCase()); if (!n || !c || !v) throw new Error('Cita mal escrita: ' + r); return n * 1e6 + +c * 1000 + +v }

/* ---------- Quién se nombra en cada versículo ---------- */
const found = new Map()
for (const f of ['tahot-Gen-Deu', 'tahot-Jos-Est', 'tahot-Job-Sng', 'tahot-Isa-Mal', 'tagnt-Mat-Jhn', 'tagnt-Act-Rev']) {
  const greek = f.startsWith('tagnt')
  for (const line of readFileSync(join(ROOT, 'data/raw/step', f + '.txt'), 'utf8').split('\n')) {
    const m = line.match(/^(\w{3})\.(\d+)\.(\d+)\S*?#\d+=(\S*)\t/); if (!m || (!greek && m[4] === 'X')) continue
    const id = vid(`${m[1]}.${m[2]}.${m[3]}`), c = line.split('\t')
    const form = greek ? (c[3].match(/=(\S+)/)?.[1] ?? '') : (c.slice(4, 8).find((x) => /^[HA][A-Z]/.test(x) && !/\d{3}/.test(x)) ?? '')
    for (const x of line.matchAll(/(?:=([^=»{}\t]*))?»([^@\t}»]*)@(\w{3}\.\d+\.\d+)/g)) {
      const key = `${x[2].split('|').pop().trim()}@${x[3]}`
      if (!found.has(key)) found.set(key, [])
      found.get(key).push({ id, form, word: greek ? c[2] : (x[1] ?? '') })
    }
  }
}
const named = new Map()
for (const k of found.keys()) { const n = k.split('@')[0]; named.set(n, [...(named.get(n) ?? []), k]) }
/** Solo la persona: fuera la tribu, el pueblo o la tierra que llevan su nombre. */
function verses(key) {
  const all = found.get(key), who = all.filter((x) => key === 'Adam@Gen.2.19' || /Np[mf]/.test(x.form) || /^N-.S[MF]-P/.test(x.form)), use = who.length ? who : all
  return [...new Set(use.filter((x) => key !== 'Israel@Gen.25.26' || /Jacob/.test(x.word) || (x.id >= 1032028 && x.id < 1051000)).map((x) => x.id))].sort((a, z) => a - z)
}

/* ---------- El árbol escrito a mano ---------- */
const people = [], by = new Map(), stack = [], bad = [], later = []
const person = (key, es, alt, refs) => {
  let p = by.get(key); if (p) return p
  const [name, at] = key.split('@'), keys = at ? [key] : (named.get(name) ?? [])
  if (!refs && (keys.length !== 1 || !found.has(keys[0]))) { bad.push(`${key}: ${keys.length ? 'hay varios: ' + keys.join(', ') : 'no está en los datos'}`); return null }
  const [nes, nen = name] = (es || name).split(' / '), [aes = '', aen = ''] = (alt ?? '').split(' / ')
  const forms = refs ? [] : found.get(keys[0]).map((x) => x.form)
  p = { key: refs ? key : keys[0], es: nes.trim(), en: nen.trim(), aes, aen, vs: refs ? refs.split(' ').map(vid) : verses(keys[0]), female: forms.filter((f) => /Npf|^N-..?SF-P/.test(f)).length * 2 > forms.length, up: null, ma: null, loose: false, i: -1 }
  by.set(key, p); by.set(p.key, p)
  return p
}
for (const [n, line] of readFileSync(join(ROOT, 'scripts/people.txt'), 'utf8').split('\n').entries()) {
  if (!line.trim() || line[0] === '#') continue
  const depth = line.match(/^ */)[0].length / 2, [key, es, alt, refs] = line.trim().replace(/^[+~] /, '').split('|').map((x) => x.trim()), mark = line.trim()[0]
  stack.length = Math.min(stack.length, depth)
  const up = stack[depth - 1] ?? null
  if (depth && !up) throw new Error(`Sangría en la línea ${n + 1}`)
  if (mark === '+') { later.push([up, key, es, alt, refs]); up.wife = key === '?' ? null : key; continue }
  if (by.get(key)?.up) { stack[depth] = by.get(key); continue } // Jocabed y Mahalat: ya colgadas de su padre
  const p = person(key, es, alt, refs); if (!p) { stack[depth] = { key }; continue }
  Object.assign(p, { up, ma: mark === '~' ? null : (up?.wife ?? null), loose: mark === '~' }); p.i = people.push(p) - 1; stack[depth] = p
}
const pairs = []
for (const [man, key, es, alt, refs] of later) {
  if (key === '?') continue
  const w = person(key, es, alt, refs); if (!w) continue
  w.female = true; if (w.i < 0) w.i = people.push(w) - 1
  pairs.push([man.i, w.i])
}
if (bad.length) throw new Error(bad.join('\n'))
for (const p of people) if (p.ma) p.ma = by.get(p.ma)

/* ---------- Cada parentesco, comprobado con el texto: padre e hijo se nombran juntos ---------- */
const close = (a, b, d) => a.vs.some((x) => b.vs.some((y) => Math.abs(x - y) <= d))
const far = people.filter((p) => p.up && !p.loose && !close(p, p.up, 4)).map((p) => `${p.up.key} → ${p.key}`)
const wives = pairs.filter(([m, w]) => !close(people[m], people[w], 6)).map(([m, w]) => `${people[m].key} + ${people[w].key}`)
if (process.argv.includes('--ver')) { console.log('Padre e hijo lejos en el texto:\n ' + far.join('\n ')); console.log('Parejas lejos en el texto:\n ' + wives.join('\n ')) }

/* ---------- Direcciones cortas: el nombre a secas es de quien más se nombra ---------- */
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')
const top = new Map(); for (const p of people) { const s = slug(p.en), t = top.get(s); if (!t || p.vs.length > t.vs.length) top.set(s, p) }
for (const p of people) p.id = top.get(slug(p.en)) === p ? slug(p.en) : slug(`${p.en} ${p.key.split('@')[1]}`)
if (new Set(people.map((p) => p.id)).size !== people.length) throw new Error('Direcciones repetidas')

// 1 mujer, 2 sin lista de generaciones
const rows = people.map((p) => { const r = [p.id, p.es, p.en === p.es ? 0 : p.en, p.up ? p.up.i : -1, p.ma ? p.ma.i : -1, (p.female ? 1 : 0) + (p.loose ? 2 : 0), p.vs.length]; if (p.aes || p.aen) r.push(p.aes, p.aen); return r })
mkdirSync(OUT, { recursive: true })
const save = (f, x) => { const s = JSON.stringify(x); writeFileSync(join(OUT, f), s); console.log(f, (s.length / 1024).toFixed(0) + ' KB') }
save('people.json', { people: rows, pairs })
save('refs.json', people.map((p) => p.vs.map((v, i) => (i ? v - p.vs[i - 1] : v))))
console.log(`${people.length} personas, ${people.filter((p) => p.up).length} parentescos, ${pairs.length} parejas`)

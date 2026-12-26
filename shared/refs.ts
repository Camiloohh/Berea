import { BOOKS, book } from './books'

export type Lang = 'es' | 'en'

/** Rango de versículos. v1 = 0 significa el capítulo entero; c = 0, el libro entero. */
export interface Ref { b: number; c: number; v1: number; v2: number }

/** Identificador numérico ordenable: libro·1.000.000 + capítulo·1.000 + versículo. */
export const vid = (b: number, c: number, v: number) => b * 1_000_000 + c * 1000 + v
export const unvid = (id: number) => ({ b: Math.floor(id / 1e6), c: Math.floor(id / 1000) % 1000, v: id % 1000 })

/** Rango [inicio, fin] de ids que cubre una referencia. */
export function span(r: Ref): [number, number] {
  if (!r.c) return [vid(r.b, 0, 0), vid(r.b, 999, 999)]
  if (!r.v1) return [vid(r.b, r.c, 0), vid(r.b, r.c, 999)]
  return [vid(r.b, r.c, r.v1), vid(r.b, r.c, r.v2 || r.v1)]
}
export function fromSpan(a: number, z: number): Ref {
  const s = unvid(a), e = unvid(z)
  if (!s.c) return { b: s.b, c: 0, v1: 0, v2: 0 }
  if (!s.v) return { b: s.b, c: s.c, v1: 0, v2: 0 }
  return { b: s.b, c: s.c, v1: s.v, v2: e.c === s.c ? e.v : s.v }
}

export const bookName = (n: number, lang: Lang) => book(n)[lang]

export function label(r: Ref, lang: Lang): string {
  let name = bookName(r.b, lang)
  if (!r.c) return name
  if (r.b === 19) name = lang === 'es' ? 'Salmo' : 'Psalm'
  if (!r.v1) return `${name} ${r.c}`
  return `${name} ${r.c}:${r.v1}${r.v2 > r.v1 ? '-' + r.v2 : ''}`
}

export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const squash = (s: string) => norm(s).replace(/[^a-z0-9]/g, '')

const names = new Map<string, number>()
for (const b of BOOKS) {
  for (const k of [b.es, b.en, b.code, b.osis, ...b.alias]) names.set(squash(k), b.n)
}
const roman: Record<string, string> = { i: '1', ii: '2', iii: '3' }
export function findBook(ord: string | undefined, name: string): number | undefined {
  const o = ord ? roman[ord.toLowerCase()] ?? ord[0]! : ''
  return names.get(o + squash(name))
}

const plainSlug = (n: number, lang: Lang) => norm(bookName(n, lang)).replace(/ /g, '-')
/** URL legible: "1-corintios". Si el nombre es igual en ambos idiomas, el inglés lleva "-en": cada página tiene su idioma. */
export const slug = (n: number, lang: Lang) => (lang === 'en' && plainSlug(n, 'en') === plainSlug(n, 'es') ? `${plainSlug(n, 'en')}-en` : plainSlug(n, lang))
export const fromSlug = (s: string): number | undefined => names.get(squash(decodeURIComponent(s).replace(/-en$/, '')))

const LETTER = 'A-Za-zÁÉÍÓÚÜÑáéíóúüñ'
// (ordinal)(nombre) cap(:v(-v)(, v...))
const RE = new RegExp(
  `(?<![${LETTER}\\d])(?:([123]|I{1,3}(?![${LETTER}]))\\s*(?:ª|a\\.|°|º)?\\s*)?([${LETTER}]{2,16}(?:\\s(?:of|de los)\\s[${LETTER}]{5,9})?)\\.?\\s*(\\d{1,3})(?:\\s*[:.]\\s*(\\d{1,3})(?:\\s*[-–—]\\s*(\\d{1,3})(?![\\d:.]*[:.]\\d))?((?:\\s*,\\s*\\d{1,3}(?:\\s*[-–—]\\s*\\d{1,3})?(?!\\s*[:.]?\\d)(?!\\s+[${LETTER}]))*))?(?![\\d])`,
  'g',
)

export interface Found { start: number; end: number; ref: Ref }

// Palabras corrientes que también son abreviaturas: sin versículo no se tratan como cita.
const AMBIGUOUS = new Set('ab am ag as es ec ef ex he is job mal mi na os pr re ro st tt col num ap act gal song mark est'.split(' '))

/** Encuentra citas bíblicas dentro de un texto libre, en español o inglés. */
export function findRefs(text: string): Found[] {
  const out: Found[] = []
  RE.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = RE.exec(text))) {
    let [, ord, name, ch, v1, v2, more] = m
    let b = findBook(ord, name!)
    let start = m.index
    if (!b && ord) {
      // "...parte 1 Juan" sin libro numerado: probamos sin el ordinal
      b = findBook(undefined, name!)
      if (b) start = m.index + m[0].indexOf(name!)
    }
    // «las palabras de Mateo 5:3», «the words of Matthew 5:3»: se vuelve a probar con la última palabra
    if (!b) { const cut = name!.lastIndexOf(' '); RE.lastIndex = m.index + m[0].indexOf(name!) + (cut > 0 ? cut : name!.length); continue }
    let c = +ch!
    const info = book(b)
    let a = v1 ? +v1 : 0
    // Libros de un solo capítulo: "Judas 3" es el versículo 3
    if (info.ch === 1 && !a && c > 1) { a = c; c = 1 }
    if (c < 1 || c > info.ch || a > 176) continue
    if (!v1 && a === 0) {
      const raw = name!
      const plain = squash(raw)
      const full = squash(info.es) === plain || squash(info.en) === plain || (!!ord && plain.length > 2) || ['salmo', 'psalm'].includes(plain)
      if (AMBIGUOUS.has(plain) && !(full && /^[A-ZÁÉÍÓÚÑ]/.test(raw))) continue
      if (!full) continue
    }
    if (AMBIGUOUS.has(squash(name!)) && !ord && !/^[A-ZÁÉÍÓÚÑ]/.test(name!)) continue
    const end = v2 && +v2 > a ? Math.min(+v2, 176) : a
    if (!more) {
      out.push({ start, end: m.index + m[0].length, ref: { b, c, v1: a, v2: end } })
      continue
    }
    // "Juan 3:16, 18-20" son varias citas del mismo capítulo
    let pos = m.index + m[0].length - more.length
    out.push({ start, end: pos, ref: { b, c, v1: a, v2: end } })
    for (const p of more.matchAll(/(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?/g)) {
      const x = +p[1]!, y = p[2] ? +p[2] : x
      if (x < 1 || x > 176) continue
      out.push({ start: pos + p.index!, end: pos + p.index! + p[0].length, ref: { b, c, v1: x, v2: Math.max(x, y) } })
    }
  }
  return out
}

/** Interpreta lo que alguien escribe en un buscador: "jn 3 16", "1co13", "génesis". */
export function parseQuery(q: string): Ref | undefined {
  const m = norm(q).trim().match(/^(?:([123]|i{1,3})\s+)?([123]?\s*[a-z][a-z ]*?)\.?\s*(?:(\d{1,3})(?:\s*[:., ]\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?)?)?$/)
  if (!m) return
  const b = findBook(m[1], m[2]!) ?? uniquePrefix((m[1] ? (roman[m[1]] ?? m[1]) : '') + squash(m[2]!))
  if (!b) return
  let c = m[3] ? +m[3] : 0, v1 = m[4] ? +m[4] : 0
  if (book(b).ch === 1 && c > 1 && !v1) { v1 = c; c = 1 }
  if (c > book(b).ch || v1 > 176) return
  return { b, c, v1, v2: m[5] ? Math.max(+m[5], v1) : v1 }
}
function uniquePrefix(s: string): number | undefined {
  if (s.length < 3) return
  const hit = BOOKS.filter((b) => squash(b.es).startsWith(s) || squash(b.en).startsWith(s))
  return hit.length === 1 ? hit[0]!.n : undefined
}

/** Libros que coinciden con lo que se va escribiendo. */
export function suggestBooks(q: string): number[] {
  const s = squash(q.replace(/[\d:.\s-]+$/, ''))
  if (!s) return []
  const exact = names.get(s)
  const hits = BOOKS.filter((b) => squash(b.es).replace(/^\d/, '').startsWith(s) || squash(b.en).replace(/^\d/, '').startsWith(s) || squash(b.es).startsWith(s) || squash(b.en).startsWith(s)).map((b) => b.n)
  return exact ? [exact, ...hits.filter((n) => n !== exact)].slice(0, 5) : hits.slice(0, 5)
}

/** Une las citas repetidas o contenidas en otra. */
export function uniqueRefs(refs: Ref[]): Ref[] {
  const seen = new Set<string>()
  return refs.filter((r) => {
    const k = span(r).join()
    return seen.has(k) ? false : (seen.add(k), true)
  })
}

/** Citas de las tablas de estudio, con el nombre del libro en inglés: «Gen 12:1-5; 1 Sam 16:1». Avisa si alguna está mal escrita. */
export const spansOf = (s: string): [number, number][] => s.split(';').filter((x) => x.trim()).map((x) => {
  const r = x.trim().match(/^(?:([123]) )?([A-Za-z]+) (\d+):(\d+)(?:-(\d+))?$/), b = r && findBook(r[1], r[2]!)
  if (!r || !b) throw new Error('Cita mal escrita: ' + x)
  return [vid(b, +r[3]!, +r[4]!), vid(b, +r[3]!, +(r[5] ?? r[4]!))]
})

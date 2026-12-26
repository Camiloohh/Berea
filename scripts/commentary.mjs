// Comentarios clásicos de dominio público, en inglés, desde https://bible.helloao.org (Marca de dominio público):
// Jamieson, Fausset y Brown (1871), breve y versículo a versículo, y Matthew Henry (1706-1714), amplio y por secciones.
// Cada capítulo queda como { n: versículos, i?: introducción, v: [[versículo, texto, 1 si la fuente lo corta], …] }; los párrafos se separan con saltos de línea y **negrita**.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const LIMIT = 32_600 // la fuente de Matthew Henry corta en seco lo que pasa de 32 KB
const CODE = { Sol: 'SNG', Joe: 'JOL', Phi: 'PHP', Plm: 'PHM', Jam: 'JAS', Mar: 'MRK', Joh: 'JHN', Eze: 'EZK', Nah: 'NAM', Jde: 'JUD', Jdg: 'JDG', Zac: 'ZEC', Kg1: '1KI', Kg2: '2KI', Jo1: '1JN', Jo2: '2JN', Jo3: '3JN' }
const W1252 = { 0x201c: 0x93, 0x2020: 0x86, 0x2019: 0x92, 0x2018: 0x91, 0x201d: 0x94, 0x2039: 0x8b, 0x203a: 0x9b, 0x160: 0x8a, 0x161: 0x9a, 0x152: 0x8c, 0x153: 0x9c, 0x2013: 0x96, 0x2014: 0x97 }

/** «PhÅ“nician» y «CÃ&brvbr;sar» son UTF-8 leído como si fuera otra cosa: se vuelve a leer bien. */
const mend = (s) => s.replace(/&brvbr;?/g, '\u00a6').replace(/([\u00c2-\u00c5])([\u0080-\u00bf\u0152\u0153\u0160\u0161\u2013-\u203a])/g, (x, a, b) => {
  const lo = W1252[b.charCodeAt(0)] ?? b.charCodeAt(0)
  return lo >= 0x80 && lo <= 0xbf ? String.fromCharCode(((a.charCodeAt(0) & 0x1f) << 6) | (lo & 0x3f)) : x
}).normalize('NFC')

export function readCommentaries(raw, BOOKS, REF) {
  const short = new Map()
  for (const b of BOOKS) {
    const k = b.code[0] + b.code.slice(1).toLowerCase(), name = b.n === 22 ? 'Song' : b.osis.replace(/^(\d)/, '$1 ')
    // «Co1 2:9» → «1 Cor 2:9»
    short.set(/^\d/.test(k) ? k[1].toUpperCase() + k.slice(2) + k[0] : k, name)
  }
  for (const [k, code] of Object.entries(CODE)) { const b = BOOKS.find((x) => x.code === code); short.set(k, b.n === 22 ? 'Song' : b.osis.replace(/^(\d)/, '$1 ')) }
  const stats = {}
  const tidy = (s, id) => {
    s = mend(s).replace(/\r/g, '').replace(/\s*Next: [^\n]*Chapter \d+\s*$/, '')
    let cut = false
    if (id === 'mhenry' && s.length > LIMIT) { s = s.slice(0, Math.max(...['. ', '? ', '! ', '.\n'].map((x) => s.lastIndexOf(x))) + 1); cut = true }
    s = s.replace(/\b([A-Z][a-z]{2}|[A-Z][a-z][123])(?= \d{1,3}[:.]\d)/g, (x) => short.get(x) ?? x)
      .replace(/ ?--+ ?/g, '—').replace(/&c\.?/g, 'etc.').replace(/etc\.,/g, 'etc.,').replace(/[ \t]+/g, ' ').replace(/ +([,;.])/g, '$1')
    const ps = s.split(/\n+/).map((x) => x.trim()).filter(Boolean)
      // Las palabras que se comentan van delante, en negrita: no se confunden con la explicación
      .map((x) => (id === 'jfb' ? x.replace(/^([^—*.!?]{1,110}(?:etc\.)?(?:, etc\.)?)—(?=\S)/, (_, w) => `**${w.trim()}** `) : x).replace(/^(- |> |#)/, '— '))
    return [ps.join('\n'), cut]
  }
  const out = []
  for (const id of ['jfb', 'mhenry']) {
    const path = join(raw, id, 'complete.json')
    if (!existsSync(path)) throw new Error(`Falta ${path}: mira «Regenerar o añadir textos» en el README`)
    const st = (stats[id] = { n: 0, cut: 0, odd: 0 })
    for (const b of JSON.parse(readFileSync(path, 'utf8')).books) {
      const book = BOOKS.find((x) => x.code === b.id)
      if (!book) throw new Error('Libro desconocido: ' + b.id)
      const chapters = new Map()
      for (const { chapter: ch } of b.chapters) {
        const max = REF[book.n - 1][ch.number - 1]?.length ?? 0, v = []
        for (const x of ch.content) {
          const [text, cut] = tidy(x.content.join('\n'), id)
          if (!text) continue
          if (x.number > max || x.number <= (v.at(-1)?.[0] ?? 0)) { st.odd++; continue }
          st.n++; if (cut) st.cut++
          v.push(cut ? [x.number, text, 1] : [x.number, text])
        }
        const i = ch.introduction ? tidy(ch.introduction, id)[0] : ''
        if (v.length || i) chapters.set(ch.number, { n: max, ...(i ? { i } : {}), v })
      }
      out.push({ id, b: book.n, chapters })
    }
    // Los libros que un autor no comentó también llevan archivo: así la web lo dice en vez de fallar
    for (const { n } of BOOKS) if (!out.some((x) => x.id === id && x.b === n)) out.push({ id, b: n, chapters: new Map() })
  }
  return { out, stats }
}

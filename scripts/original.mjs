// Texto original (STEP Bible, Tyndale House, CC BY 4.0): hebreo y arameo del Códice de Leningrado
// y griego del Nuevo Testamento, palabra por palabra, con su romanización y su número Strong.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { M } from './usfm.mjs'
import { spanishGloss } from './glosses.mjs'

const TAH = ['Gen-Deu', 'Jos-Est', 'Job-Sng', 'Isa-Mal'], TAG = ['Mat-Jhn', 'Act-Rev']
// Acentos de cantilación: ayudan a cantar el texto, no a leerlo. Las vocales se quedan.
const hebrew = (s) => s.replace(/[\u0591-\u05AF\u05BD\u05BF\u05C0\u05C4\u05C5\u034F\u200C\u200D]/g, '').replace(/\u05C7/g, '\u05B8').replace(/\u05BA/g, '\u05B9')
const cap = (s) => s.replace(/\p{L}/u, (c) => c.toUpperCase())

function hebrewWord(f) {
  const [w, ...tail] = f[1].split('\\')
  let text = w, para = false, link = false
  for (const p of tail) {
    if (/^\s*[פס]\s*$/.test(p)) para ||= p.includes('פ')
    else if (p.includes('־')) { text += p; link = !/[א-ת]/.test(p) }
    else if (p.includes('׃')) text += '׃'
    else if (/[א-ת]/.test(p)) text += p
  }
  const seg = f[4].replace(/^[HA]/, '').split('/')
  let rom = f[2].replace(/[\u0590-\u05FF]/g, '').split('/').map((s, i) => {
    s = s.replace(/\./g, '').toLowerCase()
    return /^Np/.test(seg[i] ?? '') || s === 'yahweh' ? cap(s) : s
  }).join('').replace(/\s+/g, ' ').trim()
  if (link && !rom.endsWith('-')) rom += '-'
  if (!link) rom = rom.replace(/-$/, '')
  const full = (f[3].match(/\{H0*(\d+[A-Z]?)/) ?? f[3].match(/^H0*(\d+[A-Z]?)/))?.[1], s = full?.match(/\d+/)[0]
  const en = f.gloss.replace(/<obj\.>/g, '').replace(/[<>]/g, '').replace(/\//g, '').replace(/\s+/g, ' ').trim()
  return { o: hebrew(text).replace(/\//g, '').replace(/\s+/g, ' ').trim(), r: rom, s: s && +s <= 8674 ? 'H' + s : '', en, para, link, full: 'H' + full }
}
function greekWord(f) {
  const m = f[1].normalize('NFC').replace(/\[\[|\]\]/g, '').match(/^(.*?) \((.*)\)$/); if (!m) return null
  const para = m[1].includes('¶'), o = m[1].replace(/[¶]/g, '').trim(), p = o.match(/[.,;·]+(?=\S?$)/)?.[0] ?? ''
  let r = m[2].replace(/['’](?=\p{L})/gu, '').trim()
  if (/^\p{L}{1,2}[\u0300-\u0345]*\u0314/u.test(o.normalize('NFD')) && !/^r?h/i.test(r)) r = 'h' + r // espíritu áspero
  const s = f[3].match(/G0*(\d+)/)?.[1]
  return { o, r: r + p.replace(/;/g, '?').replace(/·/g, ';'), s: s && +s <= 5624 ? 'G' + s : '', en: f[2].replace(/\{[^}]*\}/g, '').replace(/[<>]/g, '').replace(/[.,;:]+$/, '').trim(), es: spanishGloss(f[8] ?? '', +s, f[2]), para, full: 'G' + (f[3].match(/G0*(\d+[A-Z]?)/)?.[1] ?? '') }
}

/** Libro → capítulo → versículo → palabras. El versículo 0 es el título del salmo. */
export function readOriginal(raw, BOOKS) {
  const num = new Map(BOOKS.map((b) => [b.code.toLowerCase(), b.n]))
  const out = BOOKS.map((b) => Array.from({ length: b.ch }, () => []))
  const each = (file, take) => {
    for (const line of readFileSync(join(raw, 'step', file + '.txt'), 'utf8').split('\n')) {
      const m = line.match(/^(\w{3})\.(\d+)\.(\d+)\S*?#\d+=(\S*)\t/); if (!m) continue
      const b = num.get(m[1].toLowerCase()); if (!b) throw new Error('Libro desconocido: ' + m[1])
      const f = line.split('\t'); take(b, +m[2], +m[3], m[4], f)
    }
  }
  for (const x of TAH) each('tahot-' + x, (b, c, v, tag, f) => {
    if (tag === 'X') return // palabras que solo están en la traducción griega
    if (!/[א-ת]/.test(f[1])) return // hueco del manuscrito
    const g = [f[0], f[1], f[2], f[4], f[5]]; g.gloss = f[3]
    ;((out[b - 1][c - 1] ??= [])[v] ??= []).push(hebrewWord(g))
  })
  const late = []
  for (const x of TAG) each('tagnt-' + x, (b, c, v, tag, f) => {
    const w = greekWord(f); if (!w?.o) return
    if (/n/i.test(tag)) ((out[b - 1][c - 1] ??= [])[v] ??= []).push(w)
    else if (/k/i.test(tag)) late.push([b, c, v, w]) // solo en los manuscritos tradicionales
  })
  // Los versículos que faltan en los manuscritos antiguos se muestran completos con el texto tradicional
  const before = out.map((b) => b.map((c) => c.map((v) => !!v?.length)))
  for (const [b, c, v, w] of late) if (!before[b - 1][c - 1]?.[v]) ((out[b - 1][c - 1] ??= [])[v] ??= []).push(w)
  return out
}
const text = (ws, k) => ws.map((w, i) => w[k] + (i === ws.length - 1 || w.link || !w[k] ? '' : ' ')).join('')
/** El original (o su romanización) con la misma forma que cualquier otra versión. */
export function asBook(book, k, b) {
  let para = true
  const heads = []
  const chapters = book.map((c, ci) => {
    heads[ci] = c[0]?.length ? [[1, 'd', text(c[0], k)]] : []
    return Array.from({ length: Math.max(1, c.length - 1) }, (_, i) => {
      const ws = c[i + 1] ?? []; if (!ws.length) return ''
      const t = (para || i === 0 ? M.para : '') + text(ws, k) + (k === 'r' && b < 40 ? '.' : '')
      para = ws.at(-1).para
      return t
    })
  })
  return { chapters, heads, notes: [], strongs: [] }
}

// Diccionario griego de Abbott-Smith (1922, dominio público) en la edición de STEP Bible (CC BY 4.0).
// Se convierte a un formato mínimo: párrafos, <b>, <i> y citas <43003016> o <43003016-43003018>. La página nunca interpreta HTML.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const OTHER = { jude: 65, '1jo': 62, '2jo': 63, '3jo': 64, jhn: 43, mrk: 41, luk: 42, mar: 41, joh: 43 }
const ENT = { amp: '&', lt: '‹', gt: '›', quot: '"', nbsp: ' ' }

export function readAbbott(raw, BOOKS, REF) {
  const num = new Map([...BOOKS.map((b) => [b.code.toLowerCase(), b.n]), ...Object.entries(OTHER)])
  let links = 0, plain = 0
  const ok = (b, c, v) => (REF[b - 1]?.[c - 1]?.length ?? 0) >= v && v > 0
  /** «1Co.14.9, 19; 15.2-4» → citas sueltas. null si algo no se entiende o no existe. */
  const cites = (s) => {
    const m = s.trim().replace(/[.,;:\s]+$/, '').match(/^(\d?[A-Za-z]{2,4})\.(.+)$/), b = m && num.get(m[1].toLowerCase()); if (!b) return null
    const out = []; let c = 0
    for (const part of m[2].split(';')) for (const [i, x] of part.split(',').entries()) {
      const r = x.trim().match(/^(?:(\d+)[.:])?(\d+)(?:-(?:(\d+)[.:])?(\d+))?[a-c]?$/); if (!r) return null
      if (r[1]) c = +r[1]; else if (i === 0 || !c) { if (BOOKS[b - 1].ch !== 1) return null; c = 1 }
      const v = +r[2], z = r[4] && !r[3] ? +r[4] : v
      if (!ok(b, c, v) || !ok(b, c, z) || z < v) return null
      const id = b * 1e6 + c * 1000
      out.push(`<${id + v}${z > v ? '-' + (id + z) : ''}>`)
    }
    return out
  }
  const clean = (h) => {
    h = h.replace(/<ref='([^']*)'>((?:(?!<\/ref>|<ref)[\s\S])*(?:<ref=(?:(?!<\/ref>)[\s\S])*<\/ref>[^<]*)?)<\/ref>/g, (_, ref, text) => {
      const shown = text.replace(/<[^>]*>/g, '').trim()
      // La Septuaginta llama 1–4 Reyes a 1–2 Samuel y 1–2 Reyes: manda el nombre que imprime el diccionario
      const king = shown.match(/^([1-4])Ki\b/)?.[1] ?? ref.match(/^([34])Ki\b/)?.[1], c = cites(king ? ref.replace(/^\d\w+/, ['1Sa', '2Sa', '1Ki', '2Ki'][king - 1]) : ref)
      const end = shown.match(/[;.,:]+$/)?.[0] ?? ''
      if (!c) { plain++; return shown }
      links += c.length; return c.join(', ') + end
    })
    return h.replace(/&(\w+);/g, (x, k) => ENT[k] ?? x)
      .replace(/<br ?\/?>|<lb ?\/>/gi, '\n').replace(/<(?!\/?[bi]>|\d{7,8}(?:-\d{7,8})?>)[^>]*>/g, '')
      .replace(/_+/g, '').replace(/<(\w)>\s*<\/\1>/g, '').replace(/[ \t]+/g, ' ').replace(/ ;\]/g, ']').replace(/ +([;,.])/g, '$1')
      .replace(/\s*\((?:AS|ML)\)\s*$/, '').split('\n').map((x) => x.trim()).filter(Boolean).join('\n').trim()
  }
  const words = new Map(), best = new Map()
  for (const line of readFileSync(join(raw, 'step/tbesg.txt'), 'utf8').split('\n')) {
    const c = line.split('\t'), m = c[0]?.match(/^G0*(\d+)[A-Za-z]?$/); if (!m || +m[1] > 5624 || !c[7]?.trim()) continue
    // Un mismo número puede traer varias fichas: se queda la del diccionario y, entre ellas, la más completa
    const s = 'G' + m[1], h = c[7].replace(/\r/g, ''), score = (/\((?:AS|ML)\)\s*$/.test(h) ? 1e6 : 0) + h.length
    if (score > (best.get(s)?.[0] ?? -1)) best.set(s, [score, h])
  }
  for (const [s, [, h]] of best) { const x = clean(h); if (x) words.set(s, x) }
  return { words, links, plain }
}

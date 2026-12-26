// Diccionario: lema, romanización, sentido y origen de cada número Strong.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cleanDerivation, translate } from './derivation.mjs'

const json = (s) => JSON.parse(s.slice(s.indexOf('{', s.indexOf('=')), s.lastIndexOf('}') + 1))
/** `used`: cuántas veces aparece cada sentido (H7225G), para quedarse con el principal. */
export function readLexicon(raw, used) {
  const out = new Map()
  for (const f of ['greek', 'hebrew']) for (const [k, e] of Object.entries(json(readFileSync(join(raw, 'strongs', f + '.js'), 'utf8')))) {
    const d = cleanDerivation(e.derivation ?? '')
    out.set(k, {
      l: (e.lemma ?? '').normalize('NFC'), t: (e.translit ?? e.xlit ?? '').normalize('NFC'), g: '',
      d: d.replace(/^[;,\s]+/, ''), dx: d ? translate(d) : null,
      k: (e.strongs_def ?? '').replace(/\[idiom\]/g, '').replace(/\s*\([^()]*[\u0370-\u05ff\u1f00-\u1fff][^()]*\)/g, '').replace(/\b[GH]\d+\b/g, '').replace(/\s+/g, ' ').replace(/^[\s;,)]+|[\s;,]+$/g, ''),
      // «(con G3588)» dice cómo se usa la palabra, no de dónde viene
      roots: [...new Set(d.replace(/\((?![^()]*identi)[^()]*\bwith \{[^()]*\)/g, '').match(/[GH]\d+/g) ?? [])],
    })
  }
  // STEP: formas y sentidos breves más cuidados
  for (const f of ['tbesh', 'tbesg']) for (const line of readFileSync(join(raw, 'step', f + '.txt'), 'utf8').split('\n')) {
    const c = line.split('\t'), m = c[0]?.match(/^([GH])0*(\d+)[A-Za-z]?$/); if (!m || c.length < 7) continue
    const e = out.get(m[1] + m[2]), full = m[1] + (c[1].match(/^[GH]0*(\d+[A-Z]?)/)?.[1] ?? ''), n = used.get(full) ?? 0
    if (!e || (e.g && n <= e.n)) continue
    e.n = n
    e.g = c[6].replace(/^.*?: /, '').replace(/[\[\]<>]/g, '').trim() || '—'
    e.v = /:V/.test(c[5])
    if (c[3]) e.l = c[3].split(',')[0].replace(/\u05AB/g, '').trim().normalize('NFC')
    if (c[4]) e.t = c[4].split(',')[0].replace(/\./g, '').replace(/(^|\s)([aeiouyēō])h(?=[iuí])/g, '$1h$2').trim()
  }
  return out
}

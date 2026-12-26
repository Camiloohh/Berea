// Diccionario hebreo Brown-Driver-Briggs (1906, dominio público) en la edición de Open Scriptures (CC BY 4.0):
// los sentidos de cada palabra, con pocas citas. Sale en el mismo formato que scripts/abbott.mjs; cada tabulador es un nivel.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const TAH = ['Gen-Deu', 'Jos-Est', 'Job-Sng', 'Isa-Mal']
const POS = {
  vb: 'verb', 'vb. denom': 'verb formed from a noun', n: 'noun', 'n.m': 'masculine noun', 'n.[m.]': 'masculine noun', 'n. [m.]': 'masculine noun', 'n.f': 'feminine noun', 'n. f': 'feminine noun', 'n.[f.]': 'feminine noun', subst: 'noun',
  'n.pl': 'plural noun', 'n.m.pl': 'masculine plural noun', 'n.[m.]pl': 'masculine plural noun', 'n.f.pl': 'feminine plural noun', 'n.[f.]pl': 'feminine plural noun', 'n.f.coll': 'feminine collective noun', 'n.[m.]coll': 'masculine collective noun', 'n.[m.]du': 'masculine dual noun',
  'n.pr': 'name', 'n.pr.m': 'name of a man', 'n. pr. m': 'name of a man', 'n.pr.[m.]': 'name of a man', 'n.pr.pers.m': 'name of a man', 'n.pr.f': 'name of a woman', 'n.pr.loc': 'name of a place', 'n. pr. loc': 'name of a place', 'n.pr.gent': 'name of a people', 'n.gent': 'name of a people', 'n.pr.terr': 'name of a region', 'n.pr.mont': 'name of a mountain', 'n.pr.fl': 'name of a river', 'n.pr.flum': 'name of a river', 'n.pr.div': 'name of a god', 'n.pr.dei': 'name of God',
  adj: 'adjective', 'adj.f': 'feminine adjective', 'adj.gent': 'adjective of a people', 'adj. gent': 'adjective of a people', 'adj.verb': 'verbal adjective', 'adj.vb': 'verbal adjective', 'adj.num.ord': 'ordinal number', adv: 'adverb', prep: 'preposition', conj: 'conjunction', interj: 'interjection', pron: 'pronoun',
}
const STEM = { Hiph: 'Hiphil', Niph: 'Niphal', Pi: 'Piel', Pu: 'Pual', Hithp: 'Hithpael', Hoph: 'Hophal', Pe: 'Peal', Pa: 'Pael', Haph: 'Haphel', Pilp: 'Pilpel', Hithpa: 'Hithpaal', Hithpe: 'Hithpeel', Hithpalp: 'Hithpalpel', Nithp: 'Nithpael' }
const ASP = { Pt: 'Participle', Impf: 'Imperfect', Pf: 'Perfect', 'Pt. pass': 'Passive participle', 'Pt.pass': 'Passive participle', 'Inf. cstr': 'Infinitive construct', 'Inf. abs': 'Infinitive absolute', 'Inf. Abs': 'Infinitive absolute', 'Inf abs': 'Infinitive absolute', Inf: 'Infinitive', Imv: 'Imperative', cstr: 'Construct', 'st. c': 'Construct' }

/** Numeración hebrea → la común («Psa.12.7» → 12:6): la dan los propios textos de STEP Bible. */
function hebrewNumbers(raw) {
  const out = new Map()
  for (const x of TAH) for (const line of readFileSync(join(raw, `step/tahot-${x}.txt`), 'utf8').split('\n')) {
    const m = line.match(/^(\w{3})\.(\d+)\.(\d+)\((\d+)\.(\d+)\)/); if (m) out.set(`${m[1].toUpperCase()}.${m[4]}.${m[5]}`, [+m[2], +m[3]])
  }
  return out
}
export function readBdb(raw, BOOKS, REF) {
  const xml = readFileSync(join(raw, 'bdb/BrownDriverBriggs.xml'), 'utf8'), index = readFileSync(join(raw, 'bdb/LexicalIndex.xml'), 'utf8')
  const books = new Map(BOOKS.map((b) => [b.osis.toLowerCase(), b])), heb = hebrewNumbers(raw)
  let links = 0, plain = 0
  const cite = (r, shown) => {
    const one = (x) => {
      const m = x.match(/^(\w+)\.(\d+)\.(\d+)(?:![a-d])?$/), b = m && books.get(m[1].toLowerCase()); if (!b) return 0
      const [c, v] = heb.get(`${b.code}.${+m[2]}.${+m[3]}`) ?? [+m[2], +m[3]]
      const x1 = Math.max(1, v) // el título de un salmo se cita con su primer versículo
      return (REF[b.n - 1]?.[c - 1]?.length ?? 0) >= x1 ? b.n * 1e6 + c * 1000 + x1 : 0
    }
    const [a, z] = r.split('-').map(one)
    if (!a || z === 0) { plain++; return shown }
    links++; return `<${a}${z > a && Math.floor(z / 1000) === Math.floor(a / 1000) ? '-' + z : ''}>`
  }
  const entry = (x) => {
    let depth = 0, head = true
    const t = x.replace(/^<entry[^>]*>|<\/entry>$/g, '').replace(/<status[^>]*>[^<]*<\/status>|<page[^>]*\/>/g, '').replace(/\s+/g, ' ')
      // El árabe, el siríaco y el etíope faltan en esta edición: solo queda el nombre de la lengua en su lugar
      .replace(/(?:<foreign[^>]*>(?:Arabic|Syriac|Ethiopic|Persian)<\/foreign>[,;]? ?)+/g, '').replace(/<\/?foreign[^>]*>/g, '')
      .replace(/<ref r="([^"]*)">([^<]*)<\/ref>/g, (_, r, s) => cite(r, s))
      .replace(/<pos>([^<]*)<\/pos>/g, (_, s) => POS[s] ?? s).replace(/<stem>([^<]*)<\/stem>\.?/g, (_, s) => `<b>${STEM[s.replace(/\.$/, '')] ?? s}</b>`).replace(/<asp>([^<]*)<\/asp>\.?/g, (_, s) => `<i>${ASP[s.replace(/\.$/, '')] ?? s}</i>`)
      .replace(/<w[^>]*\/>/g, '').replace(/<w[^>]*>([^<]*)<\/w>/g, (_, s) => { const h = head; head = false; return h ? `<b>${s}</b>` : s })
      .replace(/<(\/?)def>/g, '<$1b>').replace(/<(\/?)em>/g, '<$1i>')
      .replace(/<sense n="([^"]*)"\/>/g, '')
      .replace(/<sense(?: n="([^"]*)")?>|<\/sense>/g, (m, n) => { if (m[1] === '/') { depth--; return '\n' + '\t'.repeat(depth) } depth++; return '\n' + '\t'.repeat(depth - 1) + (n ? n + '. ' : '') })
    return t.replace(/&lt;/g, '‹').replace(/&gt;/g, '›').replace(/&amp;/g, '&').split('\n').map((l) => l.replace(/ +/g, ' ').replace(/^(\t*) /, '$1').replace(/<(\w)>\s*<\/\1>/g, '').replace(/ +([,;.)])/g, '$1').trimEnd())
      // «1.» sin texto propio se une a su primer apartado: «1. a. beginning»
      .filter((l) => l.trim()).reduce((o, l) => { const p = o.at(-1); if (p && /^\t*\w+\.$/.test(p)) o[o.length - 1] = p + ' ' + l.trim(); else o.push(l); return o }, []).join('\n')
  }
  const entries = new Map(); for (const m of xml.matchAll(/<entry id="([^"]+)"[^>]*>[\s\S]*?<\/entry>/g)) entries.set(m[1], m[0])
  const ids = new Map()
  for (const m of index.matchAll(/<xref ([^>]*)\/>/g)) {
    const s = m[1].match(/strong="(\d+)"/)?.[1], id = m[1].match(/bdb="([^"]+)"/)?.[1]; if (!s || !entries.has(id)) continue
    if (!ids.has(s)) ids.set(s, new Set()); ids.get(s).add(id)
  }
  // Si un número reúne varias palabras iguales, primero la más desarrollada
  const words = new Map(); for (const [s, set] of ids) words.set('H' + s, [...set].map((id) => entry(entries.get(id))).filter(Boolean).sort((a, z) => z.length - a.length).join('\n\n'))
  return { words, links, plain }
}

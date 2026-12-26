// Un documento sencillo que se puede llevar a Word o al papel (y de ahí a PDF).
// Las citas siguen siempre la misma forma: «texto» (Juan 3:16, RV1909), y las fuentes van al final.
import { fromSpan, label, type Ref } from '../../shared/refs'
import { etym, strong, verses } from '../bible/data'
import { t, tn } from '../lib/i18n'
import { get, list, type Note } from '../lib/marks'
import { itemIds, nbKey, type Item, type Notebook } from '../lib/notebooks'
import { prefs, textDir, textLang, verName, verShort, version } from '../lib/prefs'
import { blocksOf } from '../lib/rich'

export interface Run { t: string; b?: 1; i?: 1; sup?: 1; lang?: string; rtl?: 1 }
export interface Block { k: 'h' | 'p' | 'q' | 'li' | 'src'; runs: Run[]; rtl?: 1; keep?: 1 }
export interface Doc { title: string; blocks: Block[] }

const es = () => prefs.lang === 'es'
const quoted = (s: string) => (es() ? `«${s}»` : `“${s}”`)
const name = (r: Ref) => label(r, prefs.lang)
const at = (a: number, z = a) => fromSpan(a, z)
const short = () => verShort(version(prefs.ver), prefs.lang)

/** Pasaje citado: el texto y, entre paréntesis, la referencia y la versión. */
async function passage(a: number, z: number): Promise<Block[]> {
  const r = at(a, z), vs = await verses(prefs.ver, r), cite = `(${name(r)}, ${short()})`
  if (!vs.length) return [{ k: 'p', runs: [{ t: `${name(r)}. ${t('cmp_absent')}` }] }]
  const lang = textLang(prefs.ver, r.b), rtl = textDir(prefs.ver, r.b) === 'rtl' ? 1 as const : undefined, own = lang === prefs.lang ? {} : { lang }
  const text: Run[] = vs.flatMap((v, i) => [...(vs.length > 1 ? [{ t: String(v.v), sup: 1 as const }] : []), { t: v.text + (i < vs.length - 1 ? ' ' : ''), ...own, rtl }])
  // De derecha a izquierda, la referencia va en su propia línea para que no se mezclen las direcciones
  if (rtl) return [{ k: 'q', runs: text, rtl, keep: 1 }, { k: 'q', runs: [{ t: cite }] }]
  return [{ k: 'q', runs: [{ t: es() ? '«' : '“' }, ...text, { t: `${es() ? '»' : '”'} ${cite}` }] }]
}
const inline = (s: string): Run[] => s.split(/\*\*(.+?)\*\*/).map((x, i): Run => (i % 2 ? { t: x, b: 1 } : { t: x })).filter((r) => r.t)
function text(s: string | undefined): Block[] {
  return blocksOf(s ?? '').flatMap((b): Block[] => (b.k === 'h' ? [{ k: 'h', runs: inline(b.lines[0]!), keep: 1 }] : b.k === 'l' ? b.lines.map((x) => ({ k: 'li', runs: inline(x) })) : b.lines.map((x) => ({ k: b.k === 'q' ? 'q' : 'p', runs: inline(x) }))))
}
/** El origen trae las raíces como {G25|agapaō|amar}. */
export const plainOrigin = (s: string) => s.replace(/\{\w+\|([^|}]*)\|([^}]*)\}/g, (_, tr: string, g: string) => (g ? `${tr} (${quoted(g)})` : tr)).replace(/^\p{Ll}/u, (c) => c.toUpperCase())
export async function wordInfo(k: string) {
  const [x, note] = await Promise.all([strong(k), etym(prefs.lang, k).catch(() => undefined)])
  if (!x) return
  const L = es() ? 0 : 1
  return { l: x.l, r: x.t, g: x.g[L], n: x.n, lang: k[0] === 'H' ? 'he' : 'el', origin: note ?? (x.d[L] ? plainOrigin(x.d[L]!) : '') }
}
async function word(k: string, a?: number): Promise<Block[]> {
  const w = await wordInfo(k)
  if (!w) return []
  return [
    { k: 'p', keep: 1, runs: [{ t: w.l, b: 1, lang: w.lang, rtl: w.lang === 'he' ? 1 : undefined }, { t: ' ' }, { t: w.r, i: 1 }, { t: `${w.g ? `, ${quoted(w.g)}` : ''}. ${t(w.lang === 'he' ? 'nb_he' : 'nb_el')}. ${tn(w.n, 'word_n1', 'word_n')}${a ? `; ${t('nb_seen', { x: name(at(a)) })}` : ''}.` }] },
    ...(w.origin ? [{ k: 'p' as const, runs: [{ t: w.origin }] }] : []),
  ]
}
async function piece(x: Item): Promise<Block[]> {
  if (x.k === 't') return text(x.n)
  if (x.k === 'w') return [...await word(x.s, x.a), ...text(x.n)]
  if (x.k === 'v') return [...await passage(x.a, x.z), ...text(x.n)]
  return [{ k: 'p', keep: 1, runs: [{ t: `${name(at(x.a1, x.z1))} – ${name(at(x.a2, x.z2))}`, b: 1 }] }, ...await passage(x.a1, x.z1), ...await passage(x.a2, x.z2), ...text(x.n)]
}
function sources(verse: boolean, word: boolean): Block[] {
  const v = version(prefs.ver), pd = es() ? 'Dominio público' : 'Public domain'
  const out = [
    ...(verse ? [`${verName(v, prefs.lang)} (${short()}${v.year ? `, ${v.year}` : ''}). ${v.by ?? pd}.`] : []),
    ...(word ? [es() ? 'Palabras del original: STEP Bible, Tyndale House (CC BY 4.0), y diccionarios de James Strong (1890), edición de Open Scriptures (CC BY-SA).' : 'Original words: STEP Bible, Tyndale House (CC BY 4.0), and James Strong’s dictionaries (1890), Open Scriptures edition (CC BY-SA).'] : []),
    es() ? 'Preparado con Berea, berea.site.' : 'Prepared with Berea, berea.site.',
  ]
  return [{ k: 'h', runs: [{ t: t('exp_sources') }], keep: 1 }, ...out.map((x): Block => ({ k: 'src', runs: [{ t: x }] }))]
}
export async function notebookDoc(nb: string): Promise<Doc> {
  const items = itemIds(nb).map((id) => get<Item>(id)!)
  return { title: get<Notebook>(nbKey(nb))?.t || t('nb_untitled'), blocks: [...(await Promise.all(items.map(piece))).flat(), ...sources(items.some((x) => x.k === 'v' || x.k === 'l'), items.some((x) => x.k === 'w'))] }
}
/** Todas las notas, en el orden de la Biblia. */
export async function notesDoc(): Promise<Doc> {
  const all = list<Note>('note').map(([, x]) => x).sort((a, z) => a.a - z.a)
  return { title: t('exp_notes'), blocks: [...(await Promise.all(all.map(async (x) => [...await passage(x.a, x.z), ...text(x.text)]))).flat(), ...sources(true, false)] }
}

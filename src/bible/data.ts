import { COM_PACK, IL_PACK, OWN_FILE, PACK } from '../../shared/versions'
import type { Ver } from '../lib/prefs'
import type { Lang } from '../../shared/refs'
import { span, unvid, type Ref } from '../../shared/refs'

export interface BookData {
  c: string[][] // texto con marcas, por capítulo y versículo
  h: [number, string, string][][] // títulos: [antes del versículo, clase, texto]
  f: (0 | Record<number, string[]>)[] // notas al pie
  j?: (0 | Record<number, number>)[] // versículos unidos al texto de uno anterior: { 4: 3, 5: 3 }
}
const mem = new Map<string, Promise<unknown>>()
/** Descarga un archivo de datos una sola vez; si falla, se puede reintentar. */
export function file<T>(p: string): Promise<T> {
  let x = mem.get(p)
  if (!x) {
    x = fetch('/bible/' + p).then((r) => { if (!r.ok || !r.headers.get('content-type')?.includes('json')) throw new Error('offline'); return r.json() })
    mem.set(p, x)
    x.catch(() => mem.delete(p))
  }
  return x as Promise<T>
}
export const loadBook = (ver: Ver, b: number) => file<BookData>(`${ver}/${b}.json`)
/** Un capítulo suelto. Un número en vez de texto indica en qué versículo está incluido. */
const loadChapter = async (ver: Ver, b: number, c: number) => (await file<(string | number)[][]>(`${ver}/c/${b}-${Math.floor((c - 1) / PACK)}.json`))[(c - 1) % PACK] ?? []

export interface VerseText { v: number; text: string }
/** Texto de una cita, sin descargar el libro completo. */
export async function verses(ver: Ver, r: Ref): Promise<VerseText[]> {
  const all = await loadChapter(ver, r.b, r.c || 1), out: VerseText[] = []
  const from = r.v1 || 1, to = r.v1 ? Math.max(r.v2, r.v1) : all.length
  for (let i = from; i <= to; i++) {
    const x = all[i - 1], v = typeof x === 'number' ? x : i, text = all[v - 1]
    if (text && typeof text === 'string' && out.at(-1)?.v !== v) out.push({ v, text })
  }
  return out
}

/** Referencias cruzadas de un versículo como rangos [inicio, fin]. */
export async function crossRefs(id: number): Promise<[number, number][]> {
  const { b } = unvid(id)
  const x = await file<Record<string, (number | [number, number])[]>>(`xref/${b}.json`)
  return (x[id % 1e6] ?? []).map((r) => (Array.isArray(r) ? r : [r, r]))
}
type Pair = [es: string, en: string]
export interface Strong {
  l: string; t: string; g: Pair // palabra, cómo suena, sentido breve
  n: number // cuántas veces aparece
  d: [string | null, string]; k: string // origen, y definición breve en inglés
  f?: [string, string, string, string][] // palabras emparentadas
}
export const strong = async (s: string) => (await file<Record<string, Strong>>(`strong/${s[0]}${Math.floor(+s.slice(1) / 100)}.json`))[s]
/** Orígenes explicados a mano para las palabras principales (data/etym.json). */
export const etym = async (lang: Lang, s: string) => (await file<Record<string, string>>(`etym/${lang}.json`))[s]

export interface Word { o: string; r: string; s: string; g: Pair }
/** Un versículo palabra por palabra en su idioma original. */
export async function interlinear(b: number, c: number, v: number): Promise<Word[]> {
  const x = (await file<(string | number)[][][]>(`il/${b}-${Math.floor((c - 1) / IL_PACK)}.json`))[(c - 1) % IL_PACK]?.[v - 1] ?? [], out: Word[] = []
  for (let i = 0; i < x.length; i += 5) out.push({ o: x[i] as string, r: x[i + 1] as string, s: x[i + 2] ? `${b < 40 ? 'H' : 'G'}${x[i + 2]}` : '', g: [x[i + 3] as string, x[i + 4] as string] })
  return out
}
/** Otra lectura de una palabra: cómo se escribe, qué significa, su gramática y qué ediciones la traen («TR+Byz»). */
export interface Reading { o: string; r: string; g: Pair; code: string; eds: string }
/** Una palabra que no está igual en todas las ediciones; en hebreo, lo escrito (ketiv) cuando se lee otra cosa. */
export interface Diff { i: number; eds: string; alt: Reading[]; ketiv?: string }
/** Una palabra que solo traen otras ediciones, tras `at` palabras del texto. */
export interface Added { at: number; eds: string; o: string; r: string; g: Pair }
export interface Gram { codes: string[]; diffs: Diff[]; added: Added[] }
interface GramFile { m: string[]; c: number[][][]; v?: Record<string, [number, string, string[][]?][]>; x?: Record<string, [number, ...string[]][]> }
/** Gramática y variantes de un versículo, palabra a palabra, en el mismo orden que `interlinear`. */
export async function gram(b: number, c: number, v: number): Promise<Gram> {
  const x = await file<GramFile>(`gram/${b}-${Math.floor((c - 1) / IL_PACK)}.json`), at = `${c}.${v}`
  return {
    codes: (x.c[(c - 1) % IL_PACK]?.[v - 1] ?? []).map((i) => x.m[i]!),
    diffs: (x.v?.[at] ?? []).map(([i, eds, alt]) => (b < 40 ? { i, eds: '', alt: [], ketiv: eds } : { i, eds, alt: (alt ?? []).map(([o, r, es, en, code, e]) => ({ o: o!, r: r!, g: [es!, en!], code: code!, eds: e! })) })),
    added: (x.x?.[at] ?? []).map(([n, eds, o, r, es, en]) => ({ at: n, eds: eds!, o: o!, r: r!, g: [es!, en!] })),
  }
}
export interface Conc { forms: { o: string; code: string; other: boolean }[]; rows: { id: number; f: number[] }[] }
/** Dónde aparece una palabra en toda la Biblia y en qué forma. `n`: cuántas veces, para saber en qué archivo está. */
export async function concordance(s: string, n: number): Promise<Conc | null> {
  const x = (await file<Record<string, { f: [string, string, 1?][]; r: number[] }>>(`conc/${n >= OWN_FILE ? s : s[0]! + Math.floor(+s.slice(1) / 100)}.json`))[s]; if (!x) return null
  const rows: Conc['rows'] = []; let id = 0
  for (const k of x.r) if (k < 0) rows[rows.length - 1]!.f.push(-k - 1); else rows.push({ id: (id += k), f: [] })
  return { forms: x.f.map(([o, code, other]) => ({ o, code, other: !!other })), rows }
}
/** Diccionario completo en inglés: Abbott-Smith (griego) o Brown-Driver-Briggs (hebreo y arameo). */
export const dictionary = async (s: string) => (await file<Record<string, string>>(`dict/${s[0]}${Math.floor(+s.slice(1) / 100)}.json`))[s]
export type Classic = keyof typeof COM_PACK
export interface Remark { a: number; z: number; text: string; intro?: true; cut?: true }
/** Lo que un comentario clásico dice de un versículo: la nota que lo cubre y, al empezar el capítulo, su introducción. */
export async function commentary(which: Classic, id: number): Promise<Remark[]> {
  const { b, c, v } = unvid(id), size = COM_PACK[which], base = id - v
  const ch = (await file<(0 | { n: number; i?: string; v: [number, string, 1?][] })[]>(`com/${which}/${b}-${Math.floor((c - 1) / size)}.json`))[(c - 1) % size]
  if (!ch) return []
  const i = ch.v.findLastIndex((x) => x[0] <= v), x = ch.v[i], out: Remark[] = []
  if (ch.i && i < 1 && (i < 0 || v === x![0])) out.push({ a: base, z: base + 999, text: ch.i, intro: true })
  // El breve no dice hasta dónde llega cada nota; el amplio va por secciones seguidas
  if (x) out.push({ a: base + x[0], z: base + (which === 'jfb' ? x[0] : (ch.v[i + 1]?.[0] ?? ch.n + 1) - 1), text: x[1], ...(x[2] ? { cut: true as const } : {}) })
  return out
}
export const refSpanKey = (r: Ref) => span(r).join('-')

/** Un versículo por día, el mismo para todos. */
const DAILY = [43003016, 19023001, 23041010, 45008028, 50004013, 24029011, 20003005, 6001009, 40011028, 19046001, 58011001, 47005017, 49002008, 62004008, 19119105, 43014006, 40006033, 45012002, 48005022, 19027001, 60005007, 59001005, 46013004, 25003022, 23040031, 43008012, 19091001, 51003023, 55003016, 66003020, 19034008, 33006008, 40005016, 45005008, 50004006, 58004016, 19037005, 43015005, 23053005, 20018010, 54004012, 62001009, 19051010, 45015013, 42001037, 36003017, 19121001, 43011025, 49006010, 47012009, 61003009, 19103001, 40028020, 44001008, 48002020, 65001024, 26036026, 5031006, 19139014, 45010009, 43013034, 14007014]
export const dailyVerse = () => DAILY[Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) % DAILY.length]!

// Datos de los mapas (public/geo, los hace scripts/geo.mjs).
import { prefs } from '../lib/prefs'

/** Clase: 0 poblado, 1 región, 2 monte, 3 agua, 4 valle o paraje. Certeza: 2 segura, 1 probable, 0 discutida. */
export interface Spot { id: string; es: string; en: string; x: number; y: number; kind: 0 | 1 | 2 | 3 | 4; sure: 0 | 1 | 2; n: number; alt?: { es: string; en: string } }
export interface Shape { q: number; world: Box; holy: Box; land: number[][]; lakes: number[][]; rivers: number[][] }
export type Box = [number, number, number, number]
type Row = [string, string, string, number, number, Spot['kind'], Spot['sure'], number, string?, string?]

const mem = new Map<string, Promise<unknown>>()
function json<T>(f: string): Promise<T> {
  let x = mem.get(f)
  if (!x) { x = fetch(`/geo/${f}.json`).then((r) => { if (!r.ok) throw new Error('offline'); return r.json() }); mem.set(f, x); x.catch(() => mem.delete(f)) }
  return x as Promise<T>
}
/** Posición en el mapa (proyección de Mercator, de 0 a 1). */
export function merc(lon: number, lat: number): [number, number] { const s = Math.sin(lat * Math.PI / 180); return [lon / 360 + .5, .5 - Math.log((1 + s) / (1 - s)) / 4 / Math.PI] }

let list: Promise<Spot[]> | undefined
/** Ordenados por cuántas veces se nombran. */
export const spots = () => (list ??= json<Row[]>('places').then((rows) => rows.map(([id, es, en, lon, lat, kind, sure, n, aes, aen]) => { const [x, y] = merc(lon, lat); return { id, es, en, x, y, kind, sure, n, ...(aes || aen ? { alt: { es: aes ?? '', en: aen ?? '' } } : {}) } })).catch((e) => { list = undefined; throw e }))
export const shape = () => json<Shape>('map')
let index: Promise<Map<string, number[]>> | undefined
export const verseIndex = () => (index ??= json<Record<string, number[]>>('refs').then((r) => new Map(Object.entries(r).map(([k, d]) => { let n = 0; return [k, d.map((x) => (n += x))] }))).catch((e) => { index = undefined; throw e }))
/** Lugares que se nombran en un versículo. */
export async function spotsAt(id: number): Promise<Spot[]> { const [all, at] = await Promise.all([spots(), verseIndex()]); return all.filter((s) => at.get(s.id)!.includes(id)) }
export const spotName = (s: Spot) => s[prefs.lang]

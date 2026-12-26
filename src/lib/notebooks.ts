// Cuadernos por tema. Cada pieza es una marca aparte: así caben cuadernos largos y,
// si se edita desde dos dispositivos, solo compite la pieza que cambió.
import { batch, createSignal } from 'solid-js'
import { get, list, put, updatedAt } from './marks'

export type Piece =
  | { k: 'v'; a: number; z: number; n?: string } // pasaje, con su comentario
  | { k: 'w'; s: string; a?: number; n?: string } // palabra del original y dónde se vio
  | { k: 'l'; a1: number; z1: number; a2: number; z2: number; n?: string } // conexión entre dos pasajes
  | { k: 't'; n?: string } // texto propio
export type Item = Piece & { p: number } // p: posición dentro del cuaderno
export interface Notebook { t: string }

/** Lo que se está guardando en un cuaderno; abre la ventana para elegir cuál. */
export const [saving, setSaving] = createSignal<Piece[] | null>(null)

const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export const nbKey = (nb: string) => `nb:${nb}`
export const nbPath = (nb: string) => `/mi-estudio/cuaderno/${nb}`

/** Las piezas de un cuaderno, en su orden. */
export function itemIds(nb: string): string[] {
  const pre = `ni:${nb}.`
  return list<Item>('ni').filter(([id]) => id.startsWith(pre)).sort((a, z) => a[1].p - z[1].p || (a[0] < z[0] ? -1 : 1)).map(([id]) => id)
}
export interface Shelf { id: string; t: string; n: number; at: number }
/** Todos los cuadernos, primero el que se tocó hace menos. */
export function notebooks(): Shelf[] {
  const all = new Map(list<Notebook>('nb').map(([k, x]) => [k.slice(3), { id: k.slice(3), t: x.t, n: 0, at: updatedAt(k) }]))
  for (const [k] of list<Item>('ni')) { const s = all.get(k.slice(3, k.indexOf('.'))); if (s) { s.n++; s.at = Math.max(s.at, updatedAt(k)) } }
  return [...all.values()].sort((a, z) => z.at - a.at)
}
export function create(t: string): string { const id = rid(); put(nbKey(id), { t: t.trim().slice(0, 120) }); return id }
export function dropNotebook(nb: string) { batch(() => { for (const id of itemIds(nb)) put(id, null); put(nbKey(nb), null) }) }

const same = (a: Piece, z: Piece) => a.k !== 't' && (['k', 'a', 'z', 's', 'a1', 'z1', 'a2', 'z2'] as (keyof Piece)[]).every((f) => a[f] === z[f])
export const has = (nb: string, x: Piece) => itemIds(nb).some((id) => same(get<Item>(id)!, x))
/** Añade al final lo que no estuviera ya. Devuelve los nuevos. */
export function add(nb: string, pieces: Piece[]): string[] {
  const old = itemIds(nb).map((id) => get<Item>(id)!), out: string[] = []
  let p = old.at(-1)?.p ?? 0
  batch(() => { for (const x of pieces) if (!old.some((o) => same(o, x))) { const id = `ni:${nb}.${rid()}`; put(id, { ...x, p: ++p }); out.push(id) } })
  return out
}
/** Pone una pieza en la posición `to` (contando sin ella). */
export function place(nb: string, id: string, to: number) {
  const rest = itemIds(nb).filter((x) => x !== id), P = (i: number) => get<Item>(rest[i]!)!.p
  if (!rest.length) return
  const lo = to > 0 ? P(to - 1) : P(0) - 2, hi = to < rest.length ? P(to) : lo + 2
  batch(() => {
    if (hi - lo > 1e-6) put(id, { ...get<Item>(id)!, p: (lo + hi) / 2 })
    else [...rest.slice(0, to), id, ...rest.slice(to)].forEach((x, i) => put(x, { ...get<Item>(x)!, p: i + 1 }))
  })
}
export const setText = (id: string, n: string) => { const x = get<Item>(id); if (x) { const { n: _, ...rest } = x; put(id, n.trim() ? { ...rest, n } : rest) } }

// Cuántos aportes de la comunidad tiene cada versículo del libro abierto.
import { createResource } from 'solid-js'
import { unvid } from '../../shared/refs'
import { api } from '../lib/session'
import { spot, talkRev } from './state'

let count = 0
// La clave es un texto a propósito: con una lista nueva cada vez se pediría de nuevo en cada página
const [data] = createResource(() => spot() && `${spot()!.b}/${talkRev()}`, async (key) => {
  const [b, rev] = key.split('/').map(Number) as [number, number]
  const map = new Map<number, number>(), wide: [number, number][] = []
  try {
    for (const [a, z, n] of await api<[number, number, number][]>(`/book/${b}${rev ? '?r=' + rev : ''}`)) {
      if (!(a % 1000)) { wide.push([a, n]); continue } // sobre un capítulo o el libro entero
      for (let i = a; i <= z; i++) map.set(i, (map.get(i) ?? 0) + n)
    }
  } catch { /* sin conexión: la Biblia se lee igual, sin marcas */ }
  return { b, map, wide, key: ++count }
})
/** Todo lo comentado de un libro: versículo (o inicio de capítulo) y cuántos aportes. */
export const talkList = (b: number): [number, number][] => (data()?.b === b ? [...data()!.map, ...data()!.wide] : [])
/** Cambia cada vez que llegan datos nuevos. */
export const talkKey = () => data()?.key ?? 0
export const talkAt = (b: number, c: number, v: number) => (data()?.b === b ? data()!.map.get(b * 1e6 + c * 1000 + v) ?? 0 : 0)
export function talkOf(b: number, c: number): Map<number, number> {
  const out = new Map<number, number>()
  if (data()?.b === b) for (const [id, n] of data()!.map) { const u = unvid(id); if (u.c === c) out.set(u.v, n) }
  return out
}

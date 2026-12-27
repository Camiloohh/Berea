// La forma del árbol. La altura es la generación: Adán en la raíz, Jesús en lo más alto. El tronco es su línea; cada familia es una rama
// que sale hacia un lado, y quienes no tienen hijos anotados son las hojas. Las ramas de abajo quedan por fuera, como en un árbol de verdad.
import type { Kin, Person } from '../../shared/kin'

/** Altura de una generación en el tronco y en las ramas, y de un nombre en las hojas. */
export const STEP = 100, RISE = 74, ROW = 27
export interface Node { p: Person; x: number; y: number; kind: 'trunk' | 'branch' | 'leaf'; side: 1 | -1; hidden: number }
/** Una rama: de dónde sale, adónde llega y cuánta gente lleva detrás. `via` es el pie del tallo de las hojas. */
export interface Limb { from: Node; to: Node; w: number; loose: boolean }
export interface Stem { from: Node; x: number; y0: number; y1: number; loose: boolean; leaves: Node[] }
export interface Crown { nodes: Node[]; at: Map<Person, Node>; limbs: Limb[]; stems: Stem[]; box: [number, number, number, number] }

const BIN = 14, GAP = 20
/** Ancho aproximado de un nombre, el mismo en los dos idiomas para que el árbol no cambie de forma. */
export const nameWidth = (p: Person) => Math.max(p.es.length, p.en.length) * 7.5
interface Shape { nodes: Node[]; stems: { from: Person; x: number; y0: number; y1: number; loose: boolean; leaves: Node[] }[]; lo: Map<number, number>; hi: Map<number, number>; top: number }
const bin = (y: number) => Math.round(y / BIN)
const mark = (s: Shape, x0: number, x1: number, y0: number, y1: number) => { for (let b = bin(y0); b <= bin(y1); b++) { s.lo.set(b, Math.min(s.lo.get(b) ?? x0, x0)); s.hi.set(b, Math.max(s.hi.get(b) ?? x1, x1)) } s.top = Math.max(s.top, y1) }
const empty = (): Shape => ({ nodes: [], stems: [], lo: new Map(), hi: new Map(), top: 0 })
function put(into: Shape, s: Shape, dx: number, dy: number) {
  const d = bin(dy)
  for (const n of s.nodes) { n.x += dx; n.y += dy; into.nodes.push(n) }
  for (const t of s.stems) { t.x += dx; t.y0 += dy; t.y1 += dy; into.stems.push(t) }
  for (const [b, x] of s.lo) into.lo.set(b + d, Math.min(into.lo.get(b + d) ?? Infinity, x + dx))
  for (const [b, x] of s.hi) into.hi.set(b + d, Math.max(into.hi.get(b + d) ?? -Infinity, x + dx))
  into.top = Math.max(into.top, s.top + dy)
}
/** Cuánto hay que apartar una rama para que quepa a ese lado. */
function room(into: Shape, s: Shape, dy: number, side: 1 | -1) {
  const d = bin(dy); let x = 0
  if (side > 0) { for (const [b, lo] of s.lo) { const hi = into.hi.get(b + d); if (hi !== undefined) x = Math.max(x, hi - lo + GAP) } return x }
  for (const [b, hi] of s.hi) { const lo = into.lo.get(b + d); if (lo !== undefined) x = Math.min(x, lo - hi - GAP) }
  return x
}
/** El ramito de hojas: los nombres salen a un lado y a otro del tallo. */
function twig(from: Person, kids: Person[], loose: boolean): Shape {
  const s = empty(), base = RISE * .85, leaves: Node[] = []
  kids.forEach((p, k) => {
    const side = k % 2 ? 1 : -1, y = base + Math.floor(k / 2) * ROW + (k % 2) * ROW / 2, w = nameWidth(p) + 32
    leaves.push({ p, x: side * 9, y, kind: 'leaf', side, hidden: 0 })
    mark(s, side < 0 ? -w : 0, side < 0 ? 0 : w, y - ROW * .65, y + ROW * .65)
  })
  s.nodes.push(...leaves)
  s.stems.push({ from, x: 0, y0: base - ROW * .9, y1: leaves.at(-1)!.y + 5, loose, leaves })
  return s
}
interface Ctx { closed: Set<Person>; trunk: Set<Person> }
const parts = (p: Person, c: Ctx): Shape[] => {
  if (c.closed.has(p)) return []
  const kids = p.kids.filter((k) => !c.trunk.has(k)), out: Shape[] = []
  for (const loose of [false, true]) {
    const mine = kids.filter((k) => k.loose === loose), leaves = mine.filter((k) => !k.kids.length)
    for (const k of mine) if (k.kids.length || leaves.length === 1) out.push(branch(k, c))
    if (leaves.length > 1) out.push(twig(p, leaves, loose))
  }
  return out
}
const isTwig = (s: Shape) => s.nodes[0]!.kind === 'leaf'
const rise = (s: Shape) => (isTwig(s) ? 0 : RISE)
function branch(p: Person, c: Ctx): Shape {
  const s = empty(), kids = parts(p, c), w = nameWidth(p) / 2 + 17
  s.nodes.push({ p, x: 0, y: 0, kind: 'branch', side: 1, hidden: c.closed.has(p) ? p.all : 0 })
  mark(s, -w - (c.closed.has(p) ? 12 : 0), w + (c.closed.has(p) ? 26 : 0), -18, 18)
  // La rama más alta sigue recta; las demás se abren a los lados, primero las altas
  kids.sort((a, z) => z.top - a.top).forEach((k, i) => {
    if (!i) return put(s, k, 0, rise(k))
    const r = room(s, k, rise(k), 1), l = room(s, k, rise(k), -1), dx = r <= -l ? r : l
    put(s, k, dx, rise(k)); mark(s, Math.min(0, dx), Math.max(0, dx), 26, RISE * .5)
  })
  return s
}

export function crown(k: Kin, closed: Set<Person>): Crown {
  const trunk = new Set([...k.matthew, ...k.luke]), c: Ctx = { closed, trunk }, all = empty()
  const spot = new Map<Person, [number, number]>()
  const stem = k.matthew.slice(0, k.matthew.indexOf(k.david) + 1), kings = k.matthew.slice(stem.length, -1), other = k.luke.slice(stem.length, -1)
  stem.forEach((p, i) => spot.set(p, [0, i * STEP]))
  const y0 = (stem.length - 1) * STEP, y1 = y0 + (other.length + 1) * STEP, bow = (t: number) => 172 * Math.sin(Math.PI * t) ** .75
  // Dos caminos de David a Jesús: Mateo a la izquierda y Lucas a la derecha, que se vuelven a juntar en José y María
  kings.forEach((p, i) => { const t = (i + 1) / kings.length; spot.set(p, [-bow(t), y0 + (y1 - y0) * t]) })
  other.forEach((p, i) => { const t = (i + 1) / (other.length + 1); spot.set(p, [bow(t), y0 + (y1 - y0) * t]) })
  spot.set(k.jesus, [0, y1 + STEP * 2.1])
  for (const [p, [x, y]] of spot) { const w = nameWidth(p) / 2 + 40; mark(all, x - w, x + w, y - 24, y + 24); all.nodes.push({ p, x, y, kind: 'trunk', side: 1, hidden: 0 }) }
  for (let y = 0; y < y1 + STEP * 2; y += BIN) mark(all, -34, 34, y, y)
  const reach = (side: 1 | -1, a: number, z: number) => { let x = 0; for (let b = bin(a); b <= bin(z); b++) x = Math.max(x, side * ((side > 0 ? all.hi : all.lo).get(b) ?? 0)); return x }
  // De arriba abajo, para que las ramas de abajo rodeen a las de arriba
  for (const [p, [px, py]] of [...spot].sort((a, z) => z[1][1] - a[1][1])) {
    const kids = parts(p, c).sort((a, z) => a.top - z.top), side = kings.includes(p) && p !== kings.at(-1) ? -1 : other.includes(p) ? 1 : 0
    all.nodes.find((n) => n.p === p)!.hidden = closed.has(p) ? p.kids.filter((x) => !trunk.has(x)).reduce((n, x) => n + 1 + x.all, 0) : 0
    for (const s of kids) {
      const y = py + rise(s), to = side || (reach(1, y, y + s.top) <= reach(-1, y, y + s.top) ? 1 : -1), dx = room(all, s, y, to)
      put(all, s, dx, y); mark(all, Math.min(px, dx), Math.max(px, dx), py + 24, py + RISE * .55)
    }
  }
  // Las ramas suben al alejarse del tronco, y todo se mece un poco: así parece un árbol y no un organigrama
  const lift = (x: number) => 2300 * x * x / (x * x + 3400 ** 2), sway = (y: number) => 26 * Math.sin(y / 560)
  const move = (x: number, y: number): [number, number] => { const ny = y + lift(x); return [x + sway(ny), ny] }
  for (const n of all.nodes) [n.x, n.y] = move(n.x, n.y)
  const at = new Map(all.nodes.map((n) => [n.p, n])), limbs: Limb[] = []
  for (const n of all.nodes) if (n.kind !== 'leaf' && n.p.up) limbs.push({ from: at.get(n.p.up)!, to: n, w: n.p.all, loose: n.p.loose })
  limbs.push({ from: at.get(k.heli)!, to: at.get(k.mary.mates[0]!)!, w: 1, loose: false })
  const stems = all.stems.map((s) => { const [x, b] = move(s.x, s.y0), [, z] = move(s.x, s.y1); return { from: at.get(s.from)!, x, y0: b, y1: z, loose: s.loose, leaves: s.leaves } })
  const xs = all.nodes.map((n) => n.x), ys = all.nodes.map((n) => n.y)
  return { nodes: all.nodes, at, limbs, stems, box: [Math.min(...xs) - 60, Math.min(...ys) - 130, Math.max(...xs) + 60, Math.max(...ys)] }
}

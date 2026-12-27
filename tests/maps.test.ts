import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { book } from '../shared/books'
import { JOURNEYS } from '../shared/journeys'
import { unvid } from '../shared/refs'
import { PAUL, tripAt, tripPath, TRIPS } from '../shared/trips'

type Row = [string, string, string, number, number, number, number, number]
const read = <T,>(f: string) => JSON.parse(readFileSync(`public/geo/${f}.json`, 'utf8')) as T
const places = read<Row[]>('places'), refs = read<Record<string, number[]>>('refs'), map = read<{ q: number; world: number[]; land: number[][] }>('map')
const by = new Map(places.map((p) => [p[0], p]))
const verses = (id: string) => { let n = 0; return refs[id]!.map((d) => (n += d)) }

test('cada lugar está dentro del mapa, con nombre en los dos idiomas y versículos que existen', () => {
  expect(places.length).toBeGreaterThan(700)
  expect(by.size).toBe(places.length)
  for (const [id, es, en, lon, lat, kind, sure, n] of places) {
    expect(lon > 5.7 && lon < 56.2 && lat > 22 && lat < 45, id).toBe(true)
    expect(es && en && kind >= 0 && kind <= 4 && sure >= 0 && sure <= 2, id).toBeTruthy()
    const vs = verses(id)
    expect(vs.length, id).toBe(n)
    for (const v of vs) { const r = unvid(v); expect(r.c >= 1 && r.c <= book(r.b).ch && r.v >= 1 && r.v <= 176, `${id} ${v}`).toBe(true) }
  }
})
test('las costas empiezan dentro del recuadro', () => {
  const [x0, y0, x1, y1] = map.world as [number, number, number, number]
  for (const r of map.land) { const x = r[0]! / map.q, y = r[1]! / map.q; expect(x > x0 - .002 && x < x1 + .002 && y > y0 - .002 && y < y1 + .002).toBe(true) }
})
test('los recorridos pasan por lugares que existen y citan bien', () => {
  expect(new Set(JOURNEYS.map((j) => j.id)).size).toBe(JOURNEYS.length)
  for (const j of JOURNEYS) {
    expect(j.es && j.en && j.stops.length > 6, j.id).toBeTruthy()
    for (const s of j.stops) {
      expect(by.has(s.place), `${j.id}: ${s.place}`).toBe(true)
      expect(s.es && s.en && s.refs.length, `${j.id}: ${s.place}`).toBeTruthy()
      for (const [a, z] of s.refs) expect(z >= a && unvid(a).c <= book(unvid(a).b).ch, `${j.id}: ${a}`).toBe(true)
      for (const [x, y] of s.via) expect(x > 5.7 && x < 56 && y > 22 && y < 45, `${j.id}: ${x},${y}`).toBe(true)
    }
  }
})
test('cada recorrido tiene su propia página, con título y presentación', () => {
  expect(Object.keys(TRIPS).sort()).toEqual([PAUL.id, ...JOURNEYS.map((j) => j.id)].sort())
  for (const [id, x] of Object.entries(TRIPS)) {
    expect(x.slug).toMatch(/^[a-z]+(-[a-z]+)*$/)
    expect(tripAt(tripPath(id).split('/')[2]!)).toBe(id)
    for (const l of ['es', 'en'] as const) { expect(x.title[l].length, id).toBeLessThan(66); expect(x.intro[l].length, id).toBeLessThan(170) }
  }
})
test('casi todas las paradas se nombran en el pasaje que citan', () => {
  // Si una parada no aparece en su cita, o en el resto de su capítulo, lo normal es que la cita esté equivocada
  const odd = JOURNEYS.flatMap((j) => j.stops.filter((s) => !verses(s.place).some((v) => s.refs.some(([a, z]) => v >= a - 25 && v <= z + 12))).map((s) => `${j.id}:${s.place}`))
  // Revisadas a mano: el pasaje dice Mamre, «la casa de David», el Jordán y Grecia
  expect(odd).toEqual(['abraham:hebron', 'david:gibeah-1', 'jesus:bethany-2', 'pablo-3:corinth'])
})

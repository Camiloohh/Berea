import { expect, test } from 'vitest'
import { findRefs, label, parseQuery, slug, fromSlug, span, fromSpan } from './refs'
import { BOOKS } from './books'

const f = (s: string) => findRefs(s).map((x) => label(x.ref, 'es'))

test('citas en texto libre', () => {
  expect(f('Como dice Juan 3:16, Dios amó')).toEqual(['Juan 3:16'])
  expect(f('Ver 1 Corintios 13:4-7 y Ro 8.28')).toEqual(['1 Corintios 13:4-7', 'Romanos 8:28'])
  expect(f('1Co 13:4–7; Sal 23:1')).toEqual(['1 Corintios 13:4-7', 'Salmo 23:1'])
  expect(f('II Timoteo 3:16')).toEqual(['2 Timoteo 3:16'])
  expect(f('Juan 3:16, 18-20')).toEqual(['Juan 3:16', 'Juan 3:18-20'])
  expect(f('lean el Salmo 23 hoy')).toEqual(['Salmo 23'])
  expect(f('Song of Solomon 2:1 and Song of Songs 2:2')).toEqual(['Cantares 2:1', 'Cantares 2:2'])
  expect(f('Judas 3')).toEqual(['Judas 1:3'])
  expect(f('(Génesis 1:1; Éxodo 20:3)')).toEqual(['Génesis 1:1', 'Éxodo 20:3'])
  expect(f('Isaías 53:6 e Isaiah 6:3')).toEqual(['Isaías 53:6', 'Isaías 6:3'])
  expect(f('the words of Matthew 5:3 and the prayer of Psalm 51:10')).toEqual(['Mateo 5:3', 'Salmo 51:10'])
  expect(f('I Pedro 1:5, III Juan 4')).toEqual(['1 Pedro 1:5', '3 Juan 1:4'])
  expect(f('En Mateo 5:3, 2 Pedro 1:5')).toEqual(['Mateo 5:3', '2 Pedro 1:5'])
})
test('no confunde texto corriente con citas', () => {
  expect(f('tengo mi 3 hijos y son las 3:16')).toEqual([])
  expect(f('es 100 veces mejor')).toEqual([])
  expect(f('el 25 de diciembre de 2026')).toEqual([])
  expect(f('Juan 99:1')).toEqual([])
  expect(f('somos 12 personas')).toEqual([])
})
test('la posición encontrada corresponde al texto', () => {
  const t = 'Oye, Juan 3:16 es bello'
  const r = findRefs(t)[0]!
  expect(t.slice(r.start, r.end)).toBe('Juan 3:16')
})
test('buscador', () => {
  const q = (s: string) => { const r = parseQuery(s); return r && label(r, 'es') }
  expect(q('jn 3 16')).toBe('Juan 3:16')
  expect(q('1co13')).toBe('1 Corintios 13')
  expect(q('1 co 13:4-7')).toBe('1 Corintios 13:4-7')
  expect(q('genesis')).toBe('Génesis')
  expect(q('apocal 3')).toBe('Apocalipsis 3')
  expect(q('salmo 23')).toBe('Salmo 23')
  expect(q('gracia y paz')).toBeUndefined()
})
test('slugs e ids ida y vuelta', () => {
  for (const b of BOOKS) for (const l of ['es', 'en'] as const) expect(fromSlug(slug(b.n, l))).toBe(b.n)
  for (const r of [{ b: 43, c: 3, v1: 16, v2: 18 }, { b: 43, c: 3, v1: 0, v2: 0 }, { b: 43, c: 0, v1: 0, v2: 0 }]) expect(fromSpan(...span(r))).toEqual(r)
})

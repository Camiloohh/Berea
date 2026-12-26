import { describe, expect, it } from 'vitest'
import { EVENTS, eventAt, PARTS } from './gospels'
import { unvid, vid } from './refs'

const LAST = [
  [25, 23, 17, 25, 48, 34, 29, 34, 38, 42, 30, 50, 58, 36, 39, 28, 27, 35, 30, 34, 46, 46, 39, 51, 46, 75, 66, 20],
  [45, 28, 35, 41, 43, 56, 37, 38, 50, 52, 33, 44, 37, 72, 47, 20],
  [80, 52, 38, 44, 39, 49, 50, 56, 62, 42, 54, 59, 35, 35, 32, 31, 37, 43, 48, 47, 38, 71, 56, 53],
  [51, 25, 36, 54, 47, 71, 53, 59, 41, 42, 57, 50, 38, 31, 27, 33, 26, 40, 42, 31, 25],
]
describe('evangelios en paralelo', () => {
  it('cada versículo de los cuatro evangelios tiene su sitio, una sola vez', () => {
    const seen = new Map<number, number>()
    for (const e of EVENTS) for (const g of e.at) for (const s of g) if (!s.other) for (let i = s.a; i <= s.z; i++) seen.set(i, (seen.get(i) ?? 0) + 1)
    const bad: string[] = []
    LAST.forEach((chs, g) => chs.forEach((n, c) => { for (let v = 1; v <= n; v++) { const k = seen.get(vid(40 + g, c + 1, v)) ?? 0; if (k !== 1) bad.push(`${['Mt', 'Mr', 'Lc', 'Jn'][g]} ${c + 1}:${v} ×${k}`) } }))
    expect(bad).toEqual([])
    expect(seen.size).toBe(LAST.flat().reduce((a, n) => a + n, 0))
  })
  it('las citas existen y ningún relato queda sin sitio propio', () => {
    for (const e of EVENTS) {
      expect(e.at.some((g) => g.some((s) => !s.other)), e.es).toBe(true)
      expect(e.es && e.en && PARTS[e.part]).toBeTruthy()
      for (const s of e.at.flat()) { const u = unvid(s.z); expect(s.a <= s.z && u.v <= LAST[u.b - 40]![u.c - 1]!, `${e.es} ${s.a}`).toBe(true) }
    }
  })
  it('encuentra el relato de un versículo', () => {
    expect(eventAt(vid(41, 6, 41))?.es).toBe('Alimenta a cinco mil')
    expect(eventAt(vid(43, 3, 16))?.en).toBe('Nicodemus')
    expect(eventAt(vid(45, 1, 1))).toBeUndefined()
  })
})

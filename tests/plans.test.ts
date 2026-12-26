import { describe, expect, it } from 'vitest'
import { readdirSync, existsSync, readFileSync } from 'node:fs'
import { BOOKS } from '../shared/books'
import { PLANS, minutes, okOwn, planName, readingLabel, readings } from '../shared/plans'
import { unvid, vid } from '../shared/refs'
import { STUDY, versionFiles } from '../shared/packs'
import { VERSIONS } from '../shared/versions'

const chaptersOf = (days: ReturnType<typeof readings>) => days.flat().flatMap(([a, z]) => { const s = unvid(a), e = unvid(z); return Array.from({ length: e.c - s.c + 1 }, (_, i) => vid(s.b, s.c + i, 0)) })
const every = (from: number, to: number) => BOOKS.slice(from - 1, to).flatMap((b) => Array.from({ length: b.ch }, (_, i) => vid(b.n, i + 1, 0)))
describe('planes de lectura', () => {
  it('cada plan dura lo que dice y ningún día queda vacío', () => { for (const p of PLANS) { const d = readings(p.id); expect(d.length, p.id).toBe(p.days); expect(d.every((x) => x.length), p.id).toBe(true) } })
  it('los que prometen la Biblia entera la traen entera y una sola vez', () => { for (const [id, f, t] of [['biblia', 1, 66], ['variado', 1, 66], ['cronologico', 1, 66], ['nuevo', 40, 66], ['evangelios', 40, 43], ['salmos', 19, 20]] as const) expect(chaptersOf(readings(id)).sort((a, z) => a - z), id).toEqual(every(f, t)) })
  it('los días se parecen en largo', () => { for (const id of ['biblia', 'variado', 'cronologico', 'nuevo']) { const m = readings(id).map(minutes), avg = m.reduce((a, b) => a + b) / m.length; expect(Math.max(...m), id).toBeLessThan(avg * 2.6) } })
  it('un plan propio reparte lo elegido', () => {
    const o = { f: 45, t: 45, d: 8 }; expect(okOwn(o)).toBe(true); expect(readings('own', o)).toHaveLength(8); expect(chaptersOf(readings('own', o))).toEqual(every(45, 45)); expect(planName('own', o, 'es')).toBe('Romanos, 8 días')
    for (const x of [{ f: 45, t: 45, d: 17 }, { f: 2, t: 1, d: 3 }, { f: 0, t: 1, d: 1 }, { f: 1, t: 67, d: 5 }, undefined]) expect(okOwn(x)).toBe(false)
  })
  it('nombres de las lecturas', () => { expect(readingLabel([1001000, 1003999], 'es')).toBe('Génesis 1-3'); expect(readingLabel([19001000, 19002999], 'en')).toBe('Psalms 1-2'); expect(readingLabel([43001001, 43001018], 'es')).toBe('Juan 1:1-18') })
})
describe.runIf(existsSync('public/bible/packs.json'))('descargas sin internet', () => {
  const packs = existsSync('public/bible/packs.json') ? JSON.parse(readFileSync('public/bible/packs.json', 'utf8')) : {}
  it('cada versión tiene los archivos que se van a pedir', () => { for (const v of VERSIONS) { const have = new Set([...readdirSync(`public/bible/${v.id}`).map((f) => `${v.id}/${f}`), ...readdirSync(`public/bible/${v.id}/c`).map((f) => `${v.id}/c/${f}`)]), want = versionFiles(v.id); expect(want.filter((f) => !have.has(f)), v.id).toEqual([]); expect(packs[v.id].n, v.id).toBe(want.length) } })
  it('y el material de estudio, su lista', () => { for (const id of STUDY) { expect(packs[id].f.length).toBe(packs[id].n); expect(packs[id].kb).toBeGreaterThan(500) } })
})

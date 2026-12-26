import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ALLUSIONS, CHAPTERS, echoesOf } from '../shared/revelation'
import { findRefs, fromSpan, label, span, unvid } from '../shared/refs'
import { FACTS, PERIODS, inPeriod, pos, PROPHECIES, rows } from '../shared/timeline'
import { passageAt } from '../shared/places'
import { PASSAGES, SCHOOLS, SOURCES } from '../shared/views'

const mem = new Map<number, string[][]>()
const len = (b: number, c: number) => { if (!mem.has(b)) mem.set(b, JSON.parse(readFileSync(`public/bible/kjv/${b}.json`, 'utf8')).c); return mem.get(b)![c - 1]?.length ?? 0 }
/** Las citas que no existen en la Biblia. */
const missing = (list: [number, number][]) => list.filter(([a, z]) => { const x = unvid(a), y = unvid(z); return x.v < 1 || z < a || y.v > len(x.b, x.c) }).map(([a, z]) => label(fromSpan(a, z), 'en'))
const data = existsSync('public/bible/kjv/1.json')

describe('Antiguo Testamento en Apocalipsis', () => {
  it('cubre los 22 capítulos, en orden y sin repetir', () => {
    expect(CHAPTERS).toHaveLength(22); expect(new Set(ALLUSIONS.map((x) => x.c)).size).toBe(22)
    ALLUSIONS.reduce((p, x) => { expect(x.a, x.es).toBeGreaterThanOrEqual(p); return x.a }, 0)
    expect(new Set(ALLUSIONS.map((x) => `${x.a}|${x.es}`)).size).toBe(ALLUSIONS.length)
    for (const x of ALLUSIONS) { expect(new Set(x.ot.map((o) => o.a)).size, x.es).toBe(x.ot.length); for (const o of x.ot) expect(unvid(o.a).b, x.es).toBeLessThan(40) }
  })
  it.runIf(data)('todas las citas existen', () => expect(missing(ALLUSIONS.flatMap((x) => [[x.a, x.z], ...x.ot.map((o) => [o.a, o.z])] as [number, number][]))).toEqual([]))
  it('se encuentra desde los dos lados', () => { expect(echoesOf(66001007).map((x) => x.en)).toContain('He comes with the clouds'); expect(echoesOf(27007013).map((x) => x.c)).toEqual([1, 1, 14]); expect(echoesOf(1001001)).toEqual([]) })
})
describe('comparador de posturas', () => {
  const texts = PASSAGES.flatMap((p) => [p.same, ...Object.values(p.v).flatMap((v) => [v.say, ...v.why, v.ask])])
  it('cada pasaje tiene las cuatro posturas completas, en los dos idiomas', () => {
    expect(SCHOOLS.map((s) => s.name.es)).toEqual([...SCHOOLS.map((s) => s.name.es)].sort((a, z) => a.localeCompare(z)))
    for (const p of PASSAGES) for (const s of SCHOOLS) { const v = p.v[s.id]; expect(v.why.length, p.id).toBeGreaterThan(0); expect(v.src.length, `${p.id} ${s.id}`).toBeGreaterThan(1); for (const [id] of v.src) expect(SOURCES[id]).toBeTruthy() }
    for (const x of texts) { expect(x.es).toBeTruthy(); expect(x.en).toBeTruthy(); expect(x.es).not.toBe(x.en) }
    expect(new Set(PASSAGES.map((p) => p.id)).size).toBe(PASSAGES.length); expect(passageAt(66020004)[0]!.id).toBe('mil-anos')
  })
  it('las citas son las mismas en español y en inglés', () => { for (const x of texts) expect(findRefs(x.es).map((r) => span(r.ref).join('-')), x.es).toEqual(findRefs(x.en).map((r) => span(r.ref).join('-'))) })
  it.runIf(data)('las citas existen', () => expect(missing([...PASSAGES.map((p) => [p.a, p.z] as [number, number]), ...texts.flatMap((x) => findRefs(x.es).map((r) => span(r.ref)).filter(([a, z]) => a % 1000 && z % 1000 < 999))])).toEqual([]))
  it('ninguna cita queda sin enlazar', () => { for (const x of texts) for (const s of [x.es, x.en]) { let rest = s; for (const r of findRefs(s).reverse()) rest = rest.slice(0, r.start) + rest.slice(r.end); expect(rest).not.toMatch(/\d:\d/) } })
  it('ninguna fuente sobra', () => { const used = new Set(PASSAGES.flatMap((p) => Object.values(p.v).flatMap((v) => v.src.map((s) => s[0] as string)))); expect(Object.keys(SOURCES).filter((k) => !used.has(k) && !['clouse', 'pate'].includes(k))).toEqual([]) })
})
describe('línea de tiempo', () => {
  it('fechas en orden, dentro de alguna época, y lo discutido lleva explicación', () => {
    for (const f of FACTS) {
      expect(pos(f.to.y), f.es).toBeGreaterThanOrEqual(pos(f.from.y)); expect(PERIODS.some((p) => inPeriod(f, p)), f.es).toBe(true)
      if (f.from.disputed || f.to.disputed) expect(f.note, f.es).toBeTruthy()
      if (f.note) expect(f.note.en, f.es).toBeTruthy()
    }
  })
  it('no hay huecos entre reyes', () => { for (const lane of ['u', 'j', 'i'] as const) { const ks = FACTS.filter((f) => f.lane === lane); ks.reduce((end, k) => { expect(k.from.y, k.es).toBeLessThanOrEqual(end); return Math.max(end, k.to.y) }, ks[0]!.from.y) } expect(FACTS.filter((f) => f.lane === 'j')).toHaveLength(20); expect(FACTS.filter((f) => f.lane === 'i')).toHaveLength(20) })
  it.runIf(data)('las citas existen', () => expect(missing([...FACTS.flatMap((f) => f.refs), ...PROPHECIES.flatMap((p) => [p.said, ...(p.done ? [p.done] : [])])])).toEqual([]))
  it('las profecías con varias posturas tienen comparador', () => { for (const p of PROPHECIES) if (p.kind === 'v') expect(passageAt(p.said[0]).length, p.es).toBeGreaterThan(0); else if (p.kind === 'h' || p.kind === 'd') expect(p.note, p.es).toBeTruthy(); else expect(p.done, p.es).toBeTruthy() })
  it('las barras no se pisan', () => { const r = rows([[0, 5], [2, 4], [5, 9], [4, 6]], (x) => x as [number, number]); expect(r).toEqual([[[0, 5], [5, 9]], [[2, 4], [4, 6]]]) })
})

import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { build, line } from '../shared/kin'
import { ABOUT, HOUSES, KIN, PROMISES, TWO } from '../shared/people'
import { findRefs, fromSpan, label, span, unvid } from '../shared/refs'
import { crown, nameWidth, ROW } from '../src/study/crown'

const read = <T,>(f: string) => JSON.parse(readFileSync(`src/study/tree/${f}.json`, 'utf8')) as T
const k = build(read('people')), refs = read<number[][]>('refs').map((d) => { let n = 0; return d.map((x) => (n += x)) })
const ids = (list: { id: string }[]) => list.map((x) => x.id)
const mem = new Map<number, string[][]>()
const len = (b: number, c: number) => { if (!mem.has(b)) mem.set(b, JSON.parse(readFileSync(`public/bible/kjv/${b}.json`, 'utf8')).c); return mem.get(b)![c - 1]?.length ?? 0 }
const missing = (list: [number, number][]) => list.filter(([a, z]) => { const x = unvid(a), y = unvid(z); return x.v < 1 || z < a || y.v > len(y.b, y.c) }).map(([a, z]) => label(fromSpan(a, z), 'en'))
const data = existsSync('public/bible/kjv/1.json')

describe('Árbol de la Vida', () => {
  it('cada persona es única, tiene nombre en los dos idiomas y viene de Adán o se casó con alguien que viene de él', () => {
    expect(new Set(ids(k.list)).size).toBe(k.list.length); expect(refs).toHaveLength(k.list.length)
    for (const p of k.list) {
      expect(p.es && p.en, p.id).toBeTruthy(); expect(refs[p.i]!.length, p.id).toBe(p.n); expect(p.n, p.id).toBeGreaterThan(0)
      expect(line(p).at(-1) === k.root || p.mates.length > 0, p.id).toBe(true)
      if (p.ma) { expect(p.ma.female, p.id).toBe(true); expect(p.ma.mates, p.id).toContain(p.up) }
    }
  })
  it('las listas de Mateo 1 y Lucas 3 llegan a Jesús y solo se separan después de David', () => {
    const from = (list: string[]) => list.slice(list.indexOf('david') + 1)
    expect(ids(k.matthew).slice(0, 3)).toEqual(['adam', 'seth', 'enosh']); expect(k.matthew.at(-1)).toBe(k.jesus); expect(k.luke.at(-1)).toBe(k.jesus)
    expect(ids(k.luke).slice(0, k.luke.indexOf(k.david) + 1)).toEqual(ids(k.matthew).slice(0, k.matthew.indexOf(k.david) + 1))
    expect(from(ids(k.matthew))[0]).toBe('solomon'); expect(from(ids(k.luke))[0]).toMatch(/^nathan/)
    expect(from(ids(k.matthew)).filter((x) => x !== 'jesus' && from(ids(k.luke)).includes(x))).toEqual([])
    expect(k.jesus.ma).toBe(k.mary)
  })
  it('las fichas hablan de personas del árbol, en los dos idiomas y con las mismas citas', () => {
    for (const id of [...Object.keys(ABOUT), ...HOUSES, ...PROMISES.map((x) => x.id)]) expect(k.by.has(id), id).toBe(true)
    for (const x of [...Object.values(ABOUT), KIN, ...TWO]) { const [es, en] = [x.es, x.en].map((s) => findRefs(s).map((r) => span(r.ref).join())); expect(en, x.es).toEqual(es) }
    for (const x of Object.values(ABOUT)) expect(findRefs(x.es).length, x.es).toBeGreaterThan(0)
  })
  it.runIf(data)('todas las citas existen', () => {
    // El título de un salmo («Salmo de David») se guarda como versículo 0
    expect(missing(refs.flat().filter((x) => unvid(x).v || unvid(x).b !== 19).map((x) => [x, x]))).toEqual([])
    expect(missing([...Object.values(ABOUT), KIN, ...TWO].flatMap((x) => findRefs(x.es).map((r) => span(r.ref))).filter(([a]) => unvid(a).v || !len(unvid(a).b, unvid(a).c)))).toEqual([])
    expect(missing(PROMISES.map((x) => [x.a, x.z]))).toEqual([])
  })
  it('el dibujo no pone un nombre encima de otro, con las familias abiertas o cerradas', () => {
    const big = new Set(k.list.filter((x) => x.up && x.kids.length && !k.matthew.includes(x) && !k.luke.includes(x)))
    for (const closed of [new Set<never>(), big]) {
      const c = crown(k, closed), boxes = c.nodes.map((n) => { const w = nameWidth(n.p); return n.kind === 'leaf' ? { n, a: n.side > 0 ? n.x : n.x - w - 18, z: n.side > 0 ? n.x + w + 18 : n.x, h: ROW / 2 - 2 } : { n, a: n.x - w / 2 - 10, z: n.x + w / 2 + 10, h: 14 } })
      const over: string[] = []
      boxes.forEach((p, i) => { for (const q of boxes.slice(i + 1)) if (p.a < q.z && q.a < p.z && Math.abs(p.n.y - q.n.y) < (p.h + q.h) * .95) over.push(`${p.n.p.id} · ${q.n.p.id}`) })
      expect(over).toEqual([])
      // El linaje siempre sube
      for (const way of [k.matthew, k.luke]) way.slice(1).forEach((p, i) => expect(c.at.get(p)!.y, p.id).toBeGreaterThan(c.at.get(way[i]!)!.y))
    }
    expect(crown(k, new Set()).nodes.length + k.list.filter((p) => !p.up && p !== k.root).length).toBe(k.list.length)
  })
})

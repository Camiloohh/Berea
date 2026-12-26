// La gramática se lee bien, y todo lo que se genera de ella (npm run data) cuadra con el texto palabra por palabra.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BOOKS } from '../shared/books'
import { group, mainCode, parse } from '../shared/grammar'
import { IL_PACK, OWN_FILE } from '../shared/versions'

const say = (code: string, nt: boolean, l: 'es' | 'en' = 'es') => { const p = parse(code, nt, l), j = (x: { t: string }[]) => x.map((y) => y.t).join(' · '); return [j(p.before), j(p.main), j(p.after)].filter(Boolean).join(' | ') }
describe('gramática', () => {
  it('lee el griego', () => {
    expect(say('V-AAI-3S', true)).toBe('verbo · aoristo · voz activa · indicativo · 3.ª persona singular')
    expect(say('V-RPP-NSM', true)).toBe('verbo · perfecto · voz pasiva · participio · nominativo · masculino singular')
    expect(say('N-GSF', true, 'en')).toBe('noun · genitive · feminine singular')
    expect(say('CONJ + G1565=D-NPN', true)).toBe('conjunción | pronombre demostrativo · nominativo · neutro plural')
  })
  it('lee el hebreo y el arameo, con lo que llevan pegado', () => {
    expect(say('Hc/Vqw3ms', false)).toBe('«y» narrativo | verbo · qal · imperfecto consecutivo · 3.ª persona masculino singular')
    expect(say('HNcfsc/Sp3ms', false)).toBe('sustantivo · femenino singular · constructo | sufijo «su, lo (de él)»')
    expect(say('HR/Vqcc', false)).toBe('preposición | verbo · qal · infinitivo constructo')
    expect(say('HVqc1cp', false)).toBe('verbo · qal · cohortativo · 1.ª persona plural')
    expect(say('ANcmsd/Ta', false)).toBe('sustantivo · masculino singular · determinado | artículo arameo')
    expect(mainCode('HC/Vqw3ms', false)).toBe('HVqw3ms')
  })
  it('reúne formas parecidas para la concordancia', () => {
    expect(group('V-AAI-3S', true, 'es')).toBe(group('V-2AAI-1P', true, 'es'))
    expect(group('N-GSF', true, 'es')).toBe('genitivo singular')
    expect(group('Hc/Vhw3mp', false, 'es')).toBe('hifil · imperfecto consecutivo')
  })
})

const dir = new URL('../public/bible/', import.meta.url), J = <T>(p: string): T => JSON.parse(readFileSync(new URL(p, dir), 'utf8')) as T
type Gram = { m: string[]; c: number[][][]; v?: Record<string, [number, string, string[][]?][]>; x?: Record<string, [number, ...string[]][]> }
describe.runIf(existsSync(new URL('gram/1-0.json', dir)))('datos de las lenguas originales', () => {
  const conc = new Map<string, { f: [string, string, 1?][]; r: number[] }>()
  for (const f of readdirSync(new URL('conc/', dir))) for (const [k, v] of Object.entries(J<Record<string, { f: [string, string, 1?][]; r: number[] }>>('conc/' + f))) conc.set(k, v)
  const verses = (s: string, all = false) => { const e = conc.get(s)!, out: number[] = []; let id = 0, last = 0; for (const k of e.r) { if (k >= 0) { id += k; last = id } else if ((all || !e.f[-k - 1]![2]) && out.at(-1) !== last) out.push(last) } return out }
  const files = BOOKS.flatMap((b) => Array.from({ length: Math.ceil(b.ch / IL_PACK) }, (_, k) => [b.n, k] as const))
  it('cada palabra tiene su gramática, y toda se sabe explicar', () => {
    const bad: string[] = [], codes = [new Set<string>(), new Set<string>()]
    for (const [b, k] of files) {
      const g = J<Gram>(`gram/${b}-${k}.json`), il = J<(string | number)[][][]>(`il/${b}-${k}.json`)
      il.forEach((c, i) => c.forEach((v, j) => { if (v.length / 5 !== (g.c[i]?.[j]?.length ?? 0)) bad.push(`${b} ${k * IL_PACK + i + 1}:${j + 1}`) }))
      for (const m of g.m) codes[b > 39 ? 1 : 0]!.add(m)
      for (const m of Object.values(g.v ?? {}).flat().flatMap((d) => d[2] ?? [])) codes[1]!.add(m[4]!)
    }
    expect(bad).toEqual([])
    for (const nt of [0, 1]) for (const c of codes[nt]!) for (const l of ['es', 'en'] as const) for (const x of [...parse(c, !!nt, l).main, { t: group(c, !!nt, l) }]) if (!x.t || /undefined/.test(x.t)) bad.push(c)
    expect(bad).toEqual([])
  })
  it('la concordancia coincide con el texto, palabra por palabra', () => {
    const real = new Map<string, Set<number>>()
    for (const [b, k] of files) J<(string | number)[][][]>(`il/${b}-${k}.json`).forEach((c, i) => c.forEach((v, j) => { for (let n = 2; n < v.length; n += 5) if (v[n]) { const s = (b < 40 ? 'H' : 'G') + v[n]; if (!real.has(s)) real.set(s, new Set()); real.get(s)!.add(b * 1e6 + (k * IL_PACK + i + 1) * 1000 + j + 1) } }))
    const bad: string[] = []
    for (const [s, ids] of real) { const got = verses(s).filter((id) => id % 1000); if (got.length !== ids.size || got.some((id) => !ids.has(id))) bad.push(s) }
    expect(bad).toEqual([])
    expect(verses('H4210').every((id) => id % 1000 === 0 || real.get('H4210')!.has(id))).toBe(true) // «salmo» está casi solo en los títulos
    for (const s of ['G3588', 'H853', 'H3068', 'G2532']) expect(existsSync(new URL(`conc/${s}.json`, dir)), `${s} aparece más de ${OWN_FILE} veces`).toBe(true)
  })
  it('las variantes más conocidas están y dicen lo que deben', () => {
    const at = (b: number, c: number, v: number) => { const g = J<Gram>(`gram/${b}-${Math.floor((c - 1) / IL_PACK)}.json`); return { v: g.v?.[`${c}.${v}`] ?? [], x: g.x?.[`${c}.${v}`] ?? [] } }
    expect(at(43, 1, 18).v[0]![2]![0]!.slice(0, 6)).toEqual(['υἱός', 'huios', 'hijo', 'son', 'N-NSM', 'Tyn+TR+Byz']) // «el unigénito Dios / Hijo»
    expect(at(54, 3, 16).v.flatMap((d) => d[2] ?? []).map((a) => a[0])).toContain('θεὸς') // «Dios / quien fue manifestado»
    expect(at(45, 8, 1).x.map((w) => w[2]).join(' ')).toBe('μὴ κατὰ σάρκα περιπατοῦσιν ἀλλὰ κατὰ πνεῦμα.')
    expect(at(62, 5, 7).x.every((w) => w[1] === 'TR')).toBe(true) // la frase del Padre, el Verbo y el Espíritu
    expect(at(43, 5, 4).v.every((d) => /^TR/.test(d[1]))).toBe(true) // el ángel del estanque, solo en los manuscritos tradicionales
  })
  it('el diccionario hebreo cubre las palabras del Antiguo Testamento', () => {
    const has = new Set<string>(); for (const f of readdirSync(new URL('dict/', dir))) if (f[0] === 'H') for (const k of Object.keys(J<object>('dict/' + f))) has.add(k)
    expect([...conc.keys()].filter((k) => k[0] === 'H' && !has.has(k)).length).toBeLessThan(5)
    expect(J<Record<string, string>>('dict/H26.json').H2617).toMatch(/lovingkindness/)
    expect(J<Record<string, string>>('dict/H26.json').H2623).toContain('<19012001>') // ψ 12:2 en hebreo es Salmo 12:1
  })
  it.each([['G', 30_000, 0.93], ['H', 3000, 0.94]] as const)('las citas del diccionario %s existen y casi todas contienen la palabra', (letter, least, share) => {
    let ok = 0, all = 0; const odd: string[] = []
    for (const f of readdirSync(new URL('dict/', dir))) if (f[0] === letter) for (const [s, text] of Object.entries(J<Record<string, string>>('dict/' + f))) {
      if (/<(?!\/?[bi]>|\d{7,8}(-\d{7,8})?>)|&\w+;|__/.test(text)) odd.push(s)
      const at = new Set(verses(s, true))
      for (const m of text.matchAll(/<(\d+)(?:-(\d+))?>/g)) { const a = +m[1]!, z = +(m[2] ?? a); if (letter === 'G' && a < 4e7) continue; all++; for (let v = a; v <= z; v++) if (at.has(v)) { ok++; break } }
    }
    expect(odd).toEqual([])
    expect(all).toBeGreaterThan(least)
    expect(ok / all).toBeGreaterThan(share)
  })
})

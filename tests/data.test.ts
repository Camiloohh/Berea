// Comprueba los textos ya generados (npm run data): que estén completos, alineados y bien citados.
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BOOKS } from '../shared/books'
import { CJK, fold, foldMap } from '../shared/fold'
import { findRefs, label } from '../shared/refs'
import { IL_PACK, PACK, textDir, VERSIONS } from '../shared/versions'

const J = <T>(p: string): T => JSON.parse(readFileSync(new URL(`../public/bible/${p}`, import.meta.url), 'utf8')) as T
const mem = new Map<string, unknown>()
const il = (b: number, c: number, v: number) => {
  const p = `il/${b}-${Math.floor((c - 1) / IL_PACK)}.json`
  if (!mem.has(p)) mem.set(p, J(p))
  return (mem.get(p) as (string | number)[][][])[(c - 1) % IL_PACK]?.[v - 1] ?? []
}

describe.runIf(existsSync(new URL('../public/bible/orig/1.json', import.meta.url)))('textos', () => {
  it('cada versión trae los 66 libros con todos sus capítulos', () => {
    for (const { id } of VERSIONS) for (const b of BOOKS) {
      const x = J<(string | number)[][]>(`${id}/c/${b.n}-0.json`), last = J<(string | number)[][]>(`${id}/c/${b.n}-${Math.floor((b.ch - 1) / PACK)}.json`)
      expect(x[0]!.length, `${id} ${b.en} 1`).toBeGreaterThan(5)
      expect(last.length, `${id} ${b.en}`).toBe(((b.ch - 1) % PACK) + 1)
      for (const ch of last) expect(ch.filter(Boolean).length, `${id} ${b.en}`).toBeGreaterThan(1)
    }
  }, 30_000)
  it('los versículos unidos apuntan a un texto que existe', () => {
    for (const id of ['nbv', 'nbp', 'swa', 'irv']) for (const b of BOOKS) for (let k = 0; k * PACK < b.ch; k++)
      for (const ch of J<(string | number)[][]>(`${id}/c/${b.n}-${k}.json`)) ch.forEach((x, i) => { if (typeof x === 'number') { expect(x).toBeLessThan(i + 1); expect(typeof ch[x - 1], `${id} ${b.en} ${i + 1}`).toBe('string') } })
  })
  it('el griego usa la forma Unicode normal, para poder buscarlo y copiarlo', () => {
    for (const b of [40, 43, 66]) { const t = readFileSync(new URL(`../public/bible/orig/c/${b}-0.json`, import.meta.url), 'utf8'); expect(t === t.normalize('NFC')).toBe(true) }
  })
  it('no quedan marcas internas en los textos sueltos', () => {
    for (const { id } of VERSIONS) for (const b of [1, 19, 40, 66]) expect(readFileSync(new URL(`../public/bible/${id}/c/${b}-0.json`, import.meta.url), 'utf8')).not.toMatch(/[\uE000-\uE008]|\\\\[a-z]|\ufffd/)
  })
  it('las citas de cada origen contienen la palabra que explican', () => {
    const bad: string[] = []
    for (const lang of ['es', 'en'] as const) for (const [s, text] of Object.entries(J<Record<string, string>>(`etym/${lang}.json`))) {
      const refs = findRefs(text).map((f) => f.ref)
      if (!refs.length) bad.push(`${s} (${lang}): sin citas`)
      for (const r of refs) {
        if (!r.v1 || (r.b < 40) !== (s[0] === 'H')) continue
        const nums = il(r.b, r.c, r.v1).filter((_, i) => i % 5 === 2).map(String), k = `${s} ${label(r, 'en')}`
        if (!nums.includes(s.slice(1)) && !KIN.has(k)) bad.push(`${lang} ${k}`)
      }
    }
    expect(bad).toEqual([])
  })
  it('los dos idiomas citan los mismos pasajes', () => {
    const [es, en] = [J<Record<string, string>>('etym/es.json'), J<Record<string, string>>('etym/en.json')]
    const key = (t: string) => findRefs(t).map((f) => label(f.ref, 'en')).sort().join()
    expect(Object.keys(es).filter((k) => key(es[k]!) !== key(en[k]!)).map((k) => `${k}: ${key(es[k]!)} | ${key(en[k]!)}`)).toEqual([])
  })
})
/** Citas hechas a propósito de otra palabra de la misma familia. */
const KIN = new Set(['H2403 Judges 20:16', 'H3068 Exodus 3:14', 'H6453 Exodus 12:13', 'H6453 Isaiah 31:5', 'H6588 2 Kings 1:1', 'H7676 Genesis 2:2', 'G1680 Hebrews 6:19', 'G3101 Matthew 28:19'])

describe('buscar en cualquier escritura', () => {
  it('ignora tildes, puntos vocálicos y espíritus', () => {
    expect(fold('Señor ÉL')).toBe('senor el')
    expect(fold('בְּרֵאשִׁית')).toBe('בראשית')
    expect(fold('Ἐν ἀρχῇ ἦν ὁ λόγος')).toBe('εν αρχη ην ο λογοσ')
    expect(fold('ٱللهِ')).toBe('الله')
    expect(CJK.test('神')).toBe(true)
  })
  it('sabe de dónde viene cada letra', () => {
    const { flat, at } = foldMap('בְּרֵאשִׁית'), i = flat.indexOf('אש')
    expect('בְּרֵאשִׁית'.slice(at[i]!, at[i + 2]!)).toContain('ש')
    expect(textDir('orig', 1)).toBe('rtl'); expect(textDir('orig', 40)).toBe('ltr')
  })
})

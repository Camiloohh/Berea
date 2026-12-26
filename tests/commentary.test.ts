import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { partsOf, startAt } from '../shared/parts'
import { COM_PACK } from '../shared/versions'

type Ch = 0 | { n: number; i?: string; v: [number, string, 1?][] }
const dir = 'public/bible/com'
describe('comentarios clásicos', () => {
  it.runIf(existsSync(dir))('los archivos están completos, en orden y sin letras dañadas', () => {
    for (const [id, size] of Object.entries(COM_PACK)) {
      const files = readdirSync(`${dir}/${id}`), bad: string[] = []; let notes = 0
      for (const f of files) {
        const pack = JSON.parse(readFileSync(`${dir}/${id}/${f}`, 'utf8')) as Ch[]
        if (pack.length > size) bad.push(`${f}: sobran capítulos`)
        for (const ch of pack) if (ch) {
          let last = 0
          for (const [v, text] of ch.v) { notes++; if (v <= last || v > ch.n || !text.trim()) bad.push(`${f}:${v}`); last = v }
          for (const s of [ch.i ?? '', ...ch.v.map((x) => x[1])]) if (/Ã|Â|&\w+;|\uFFFD|<\/?[a-z]/.test(s)) bad.push(`${f}: ${/.{0,20}(?:Ã|Â|&\w+;|\uFFFD|<\/?[a-z]).{0,20}/.exec(s)![0]}`)
        }
      }
      expect(bad, id).toEqual([]); expect(notes, id).toBeGreaterThan(4000)
    }
  }, 30_000)
  it('se parten entre párrafos o frases, sin perder texto', () => {
    const long = Array.from({ length: 200 }, (_, i) => `Frase número ${i} de prueba.`).join(' '), text = `Uno.\n${long}\nDos.`, parts = partsOf(text)
    expect(parts.length).toBeGreaterThan(1); expect(Math.max(...parts.map((x) => x.length))).toBeLessThanOrEqual(2600)
    expect(parts.join(' ').replace(/\s+/g, ' ')).toBe(text.replace(/\s+/g, ' ')); for (const x of parts) expect(x).toMatch(/\.$/)
    expect(partsOf('Corto.')).toEqual(['Corto.'])
  })
  it('una sección larga se abre por donde habla del versículo', () => {
    const parts = ['Romans 8:10-16 general.', 'Now Romans 8:12 in detail.', 'Then Romans 8:15, 16.']
    expect(startAt(parts, 45008012)).toBe(1); expect(startAt(parts, 45008015)).toBe(2); expect(startAt(parts, 45008011)).toBe(0); expect(startAt(parts, 45009001)).toBe(-1)
  })
})

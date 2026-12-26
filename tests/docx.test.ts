import { describe, expect, it } from 'vitest'
import type { Doc } from '../src/study/doc'
import { crc32, docxFiles, zip } from '../src/study/docx'

const doc: Doc = { title: 'Gracia & «verdad» <1>', blocks: [{ k: 'h', runs: [{ t: 'Idea' }] }, { k: 'q', rtl: 1, runs: [{ t: 'חֶסֶד', lang: 'he', rtl: 1 }] }, { k: 'li', runs: [{ t: 'uno\u0007', b: 1 }] }, { k: 'p', runs: [{ t: 'θεός', lang: 'el', i: 1 }] }] }
describe('archivo de Word', () => {
  it('escribe XML bien formado y sin caracteres prohibidos', () => {
    for (const [path, xml] of docxFiles(doc, 'es', true)) {
      const open: string[] = []
      for (const m of xml.replace(/<\?.*?\?>/, '').matchAll(/<(\/?)([\w:]+)[^>]*?(\/?)>/g)) { if (m[1]) expect(open.pop(), path).toBe(m[2]); else if (!m[3]) open.push(m[2]!) }
      expect(open, path).toEqual([]); expect(xml).not.toMatch(/[\x00-\x08]|&(?!amp;|lt;|gt;|quot;)/)
    }
    const body = docxFiles(doc, 'es', true).find(([p]) => p === 'word/document.xml')![1]
    expect(body).toContain('Gracia &amp; «verdad» &lt;1&gt;'); expect(body).toContain('<w:rtl/>'); expect(body).toContain('<w:bidi/>')
  })
  it('empaqueta un ZIP correcto', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
    const z = zip([['a.txt', 'hola'], ['ñ/b.txt', 'adiós']]), v = new DataView(z.buffer), end = z.length - 22
    expect(v.getUint32(end, true)).toBe(0x06054b50); expect(v.getUint16(end + 10, true)).toBe(2)
    let at = v.getUint32(end + 16, true); const names: string[] = []
    for (let i = 0; i < 2; i++) {
      expect(v.getUint32(at, true)).toBe(0x02014b50)
      const size = v.getUint32(at + 24, true), n = v.getUint16(at + 28, true), local = v.getUint32(at + 42, true), data = z.slice(local + 30 + n, local + 30 + n + size)
      expect(v.getUint32(local, true)).toBe(0x04034b50); expect(crc32(data)).toBe(v.getUint32(at + 16, true)); names.push(new TextDecoder().decode(z.slice(at + 46, at + 46 + n))); at += 46 + n
    }
    expect(at).toBe(end); expect(names).toEqual(['a.txt', 'ñ/b.txt'])
  })
})

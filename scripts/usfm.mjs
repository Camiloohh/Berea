// Lee USFM (el formato de eBible.org) y lo deja en capítulos, títulos, notas y números Strong.
// Marcas de formato dentro del texto (área de uso privado de Unicode).
// Deben coincidir con src/bible/blocks.ts
export const M = { para: '\uE000', q1: '\uE001', q2: '\uE002', add: '\uE003', addEnd: '\uE004', wj: '\uE005', wjEnd: '\uE006', note: '\uE007', gap: '\uE008' }
export const PUA = /[\uE000-\uE008]/g
/** Texto corrido de un versículo, sin marcas. */
export const plain = (t) => t.replace(/[\uE000-\uE002\uE008]/g, ' ').replace(PUA, '').replace(/\s+/g, ' ').trim()

export function parseBook(src, { withStrong = false, clean } = {}) {
  const chapters = [], heads = [], notes = [], strongs = [], joins = []
  let ch = -1, v = -1, buf = '', pend = '', pendHeads = [], vnotes = [], vs = [], mode = 'none', hKind = '', hBuf = ''
  const flushVerse = () => {
    if (v < 1) return
    let text = buf.replace(/¶/g, '')
    if (clean) text = clean(text)
    text = text.replace(/\s+/g, ' ').replace(/ ?([\uE000-\uE002\uE008]) ?/g, '$1').replace(/ (\uE007)/g, '$1').replace(/\s+$/, '')
    text = text.slice(text.match(/^\s+/)?.[0].length ?? 0)
    if (withStrong && vs.length) {
      // recolocamos los números Strong tras compactar los espacios
      const flat = text.replace(PUA, '')
      const out = []; let from = 0
      for (const [w, s] of vs) {
        const t = w.replace(/\s+/g, ' ').trim(); if (!t) continue
        const at = flat.indexOf(t, from); if (at < 0) continue
        out.push([at, t.length, s]); from = at + t.length
      }
      strongs[ch][v - 1] = out
    }
    // un versículo partido en dos (12a, 12b) o repetido se une
    const old = chapters[ch][v - 1]
    chapters[ch][v - 1] = old && text ? `${old} ${text}` : old || text
    if (vnotes.length) ((notes[ch] ??= {})[v] ??= []).push(...vnotes)
    buf = ''; vnotes = []; vs = []
  }
  const flushHead = () => {
    if (hKind) { const t = hBuf.replace(/\s+/g, ' ').trim(); if (t) pendHeads.push([hKind, t]); hKind = ''; hBuf = '' }
  }
  // notas al pie primero, para no mezclar sus marcadores con los del texto
  src = src.replace(/^\uFEFF/, '').replace(/\r/g, '').replace(/\\x [\s\S]*?\\x\*/g, '').replace(/\\f \S+ ?([\s\S]*?)\\f\*/g, (_, body) => {
    const t = body.replace(/\\\+?fr [^\\]*/g, '').replace(/\\\+?w ([^|\\]*)(\|[^\\]*)?\\\+?w\*/g, '$1').replace(/\\\+?[a-z]+\d*\*?/g, ' ').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim()
    return `\\NOTE{${t}}`
  })
  const re = /\\NOTE\{([^}]*)\}|\\\+?w ([^|\\]*?)(?:\|([^\\]*?))?\\\+?w\*|\\(c|v) (\d+(?:[-,]\d+|[a-z])*)|\\(\+?[a-z]+\d*\*?)|([^\\]+)/g
  let m
  const text = (t) => { if (mode === 'head') hBuf += t; else if (mode === 'text' && v > 0) buf += t }
  while ((m = re.exec(src))) {
    if (m[1] !== undefined) { if (mode === 'text' && v > 0 && m[1]) { buf += M.note; vnotes.push(m[1]) } }
    else if (m[2] !== undefined) {
      const s = m[3]?.match(/strong="([HG])0*(\d+)/)
      if (s && mode === 'text') vs.push([m[2], s[1] + s[2]])
      text(m[2])
    } else if (m[4] === 'c') {
      flushVerse(); flushHead(); ch = parseInt(m[5]) - 1; v = 0; joins[ch] = {}; chapters[ch] = []; heads[ch] = []; strongs[ch] = []; pend = ''; mode = 'none'
    } else if (m[4] === 'v') {
      flushHead(); flushVerse(); v = parseInt(m[5]); mode = 'text'
      const last = +(m[5].match(/[-,](\d+)[a-z]?$/)?.[1] ?? v); for (let j = v + 1; j <= last; j++) { joins[ch][j] = v; chapters[ch][j - 1] ??= '' }
      for (const h of pendHeads) heads[ch].push([v, ...h]); pendHeads = []
      buf = pend; pend = ''
    } else if (m[6]) {
      const k = m[6].replace('+', '')
      if (ch < 0) { mode = 'none'; continue }
      const br = (c) => { flushHead(); mode = 'text'; pend += c }
      if (/^(p|m|mi|pi\d?|pmo|pm|pmc|pmr|po|pc|li\d?|nb|tr)$/.test(k)) br(k.startsWith('li') ? M.q1 : M.para)
      else if (/^(q|q1|qr|qc|qm\d?)$/.test(k)) br(M.q1)
      else if (/^q[234]$/.test(k)) br(M.q2)
      else if (k === 'b' || k === 'ib') br(M.gap)
      else if (/^(s|s1|s2|s3|ms|ms1|ms2|d|qa|sp|r|mr)$/.test(k)) { flushHead(); mode = 'head'; hKind = k === 'mr' ? 'r' : /^(s|ms)1?$/.test(k) ? 's1' : /^(s|ms)\d$/.test(k) ? 's2' : k; hBuf = '' }
      else if (/^(cl|cp|cd|i(mt|p|pi|s|o|ot|or|e|mi|m|li|q|ex)\d?|mte?\d?)$/.test(k)) { flushHead(); mode = 'none' }
      else if (k === 'add') text(M.add); else if (k === 'add*') text(M.addEnd)
      else if (k === 'wj') text(M.wj); else if (k === 'wj*') text(M.wjEnd)
    } else if (m[7]) {
      // un salto de línea dentro de un versículo se aplica cuando llega más texto
      if (mode === 'text' && v > 0 && pend && m[7].trim()) { buf += pend; pend = '' }
      text(m[7])
    }
    // palabras y notas tras un salto pendiente
    if ((m[2] !== undefined) && pend && mode === 'text' && v > 0) { const w = m[2]; buf = buf.slice(0, buf.length - w.length) + pend + w; pend = '' }
  }
  flushHead(); flushVerse()
  return { chapters, heads, notes, strongs, joins }
}

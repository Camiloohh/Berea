// Lleva un libro a la numeración común: { chapters, heads, notes } con la numeración de `ref`
// (los largos de cada versículo de la King James) sea cual sea la de su tradición.
import { align } from './align.mjs'
import { plain } from './usfm.mjs'

const flat = (book) => book.chapters.flatMap((c, i) => Array.from(c, (t, j) => ({
  c: i + 1, v: j + 1, t: t ?? '', n: plain(t ?? '').length, h: (book.heads[i] ?? []).filter((h) => h[0] === j + 1).map((h) => h.slice(1)), f: book.notes[i]?.[j + 1], s: book.strongs?.[i]?.[j], j: Object.entries(book.joins?.[i] ?? {}).filter(([, to]) => to === j + 1).length,
})).filter((x) => x.n))

// Numeración griega y latina de los Salmos → la hebrea que usan las biblias protestantes
const lxxPsalm = (rows) => {
  const by = new Map(); for (const x of rows) { if (!by.has(x.c)) by.set(x.c, []); by.get(x.c).push(x) }
  const out = new Map(), len = (n) => by.get(n) ?? []
  for (let n = 1; n <= 150; n++) {
    if (n <= 8 || n >= 148) out.set(n, [len(n)])
    else if (n === 9 || n === 10) out.set(n, [len(9), n])
    else if (n <= 113) out.set(n, [len(n - 1)])
    else if (n === 114 || n === 115) out.set(n, [len(113), n])
    else if (n === 116) out.set(n, [[...len(114), ...len(115)]])
    else if (n <= 146) out.set(n, [len(n - 1)])
    else out.set(147, [[...len(146), ...len(147)]])
  }
  return out
}

export function remap(book, ref, { b, lxx = false, vulgate = false }) {
  let src = flat(book)
  if (vulgate && b === 17) src = src.filter((x) => x.c < 10 || (x.c === 10 && x.v <= 3)) // adiciones griegas de Ester
  if (vulgate && b === 27) src = src.filter((x) => x.c < 13 && !(x.c === 3 && x.v > 23 && x.v < 91)) // y de Daniel
  if (b === 45) { const d = src.filter((x) => x.c === 14 && x.v > 23); if (d.length) src = [...src.filter((x) => !d.includes(x)), ...d] } // la doxología de Romanos
  const chapters = ref.map((c) => c.map(() => '')), heads = ref.map(() => []), notes = ref.map(() => 0), strongs = ref.map(() => []), joins = ref.map(() => ({}))
  let joined = 0, empty = 0, split = 0; const moves = []
  const put = (c, v, rows, k) => {
    // Dos versículos en uno: el segundo remite al anterior
    if (!rows.length) { empty++; if (k) joins[c][v + 1] = v; return }
    if (rows.length > 1) joined++
    chapters[c][v] = rows.map((x) => x.t).join(' ')
    for (const x of rows) for (const h of x.h) heads[c].push([v + 1, ...h])
    const f = rows.flatMap((x) => x.f ?? []); if (f.length) (notes[c] ||= {})[v + 1] = f
    let off = 0; const st = []
    for (const x of rows) { for (const [a, l, n] of x.s ?? []) st.push([a + off, l, n]); off += x.t.replace(/[\uE000-\uE008]/g, '').length + 1 }
    if (st.length) strongs[c][v] = st
    for (let j = 1; j <= rows.at(-1).j; j++) joins[c][v + 1 + j] = v + 1
    const x = rows.at(-1)
    if (x.c !== c + 1 || x.v !== v + 1) moves.push([c + 1, v + 1, x.c, x.v])
  }
  const byAlign = (rows, cs) => {
    const R = cs.flatMap((c) => ref[c].map((n, v) => ({ c: c + 1, v: v + 1, n })).filter((x) => x.n))
    const m = align(rows, R)
    m.forEach((ix, i) => put(R[i].c - 1, R[i].v - 1, ix.map((k) => rows[k]), ix.joined))
  }
  if (b === 19) {
    const ps = lxx ? lxxPsalm(src) : new Map(ref.map((_, i) => [i + 1, [src.filter((x) => x.c === i + 1)]]))
    for (let n = 1; n <= 150; n++) {
      let [rows, part] = ps.get(n)
      if (part) { // salmos que la numeración griega junta: 9+10 y 114+115
        const first = n === 9 || n === 114, a = ref[(first ? n : n - 1) - 1].length, z = ref[(first ? n + 1 : n) - 1].length
        const title = Math.max(0, rows.length - a - z)
        rows = first ? rows.slice(0, a + title) : rows.slice(a + title)
      }
      const d = rows.length - ref[n - 1].length
      if (d < 0 || d > 2) { split++; byAlign(rows, [n - 1]); continue }
      // Los versículos que sobran al principio son el título del salmo
      if (d) heads[n - 1].push(...rows[0].h.map((h) => [1, ...h]), [1, 'd', plain(rows.slice(0, d).map((x) => x.t).join(' '))])
      rows.slice(d).forEach((x, i) => put(n - 1, i, [x]))
    }
  } else byAlign(src, ref.map((_, i) => i))
  return { chapters, heads, notes, strongs, joins, info: { joined, empty, split, moves } }
}

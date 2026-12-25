// Búsqueda dentro de la Biblia, en un hilo aparte: no gasta servidor y funciona sin conexión.
import { CJK, fold } from '../../shared/fold'
interface Index { ids: Uint32Array; starts: Uint32Array; text: string; flat: string }
const ready = new Map<string, Promise<Index>>()

async function load(ver: string): Promise<Index> {
  const r = await fetch(`/bible/${ver}/search.txt`)
  if (!r.ok) throw new Error('offline')
  const lines = (await r.text()).split('\n')
  const ids = new Uint32Array(lines.length), starts = new Uint32Array(lines.length + 1)
  const body: string[] = []
  lines.forEach((l, i) => {
    const tab = l.indexOf('\t'), [b, c, v] = l.slice(0, tab).split('.')
    ids[i] = +b! * 1e6 + +c! * 1000 + +v!
    body.push(l.slice(tab + 1))
  })
  const flat: string[] = body.map(fold)
  let at = 0
  flat.forEach((s, i) => { starts[i] = at; at += s.length + 1 })
  starts[lines.length] = at
  return { ids, starts, text: body.join('\n'), flat: flat.join('\n') }
}
const wordy = /[\p{L}\p{N}\p{M}]/u

function search(ix: Index, q: string, lo: number, hi: number) {
  const terms = [...q.matchAll(/["«“]([^"»”]+)["»”]|(\S+)/g)].map((m) => ({ t: fold(m[1] ?? m[2]!).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}\p{M}]+$/gu, ''), exact: !!m[1] })).filter((x) => x.t.length > 1 || (x.t && (x.exact || CJK.test(x.t))))
  if (!terms.length) return { total: 0, hits: [] }
  const n = ix.ids.length
  const line = (pos: number) => { let a = 0, z = n - 1; while (a < z) { const m = (a + z + 1) >> 1; if (ix.starts[m]! <= pos) a = m; else z = m - 1 } return a }
  // Se empieza por la palabra más larga, que suele ser la menos frecuente
  terms.sort((a, z) => z.t.length - a.t.length)
  const at = (t: { t: string; exact: boolean }, from: number, end: number) => {
    if (CJK.test(t.t)) { const p = ix.flat.indexOf(t.t, from); return p < end ? p : -1 }
    for (let p = ix.flat.indexOf(t.t, from); p >= 0 && p < end; p = ix.flat.indexOf(t.t, p + 1)) {
      const before = ix.flat[p - 1], after = ix.flat[p + t.t.length]
      if (before && wordy.test(before)) continue
      if (t.exact && after && wordy.test(after)) continue
      return p
    }
    return -1
  }
  const hits: { id: number; text: string }[] = []
  let total = 0, pos = 0
  while (pos < ix.flat.length) {
    const p = at(terms[0]!, pos, ix.flat.length)
    if (p < 0) break
    const i = line(p), end = ix.starts[i + 1]! - 1
    pos = end
    const id = ix.ids[i]!
    if (id < lo || id > hi || !terms.slice(1).every((t) => at(t, ix.starts[i]!, end) >= 0)) continue
    total++
    if (hits.length < 200) hits.push({ id, text: '' })
  }
  if (hits.length) {
    texts ??= new WeakMap()
    let body = texts.get(ix)
    if (!body) texts.set(ix, (body = ix.text.split('\n')))
    const row = new Map(hits.map((h) => [h.id, h]))
    ix.ids.forEach((id, i) => { const h = row.get(id); if (h) h.text = body![i]! })
  }
  return { total, hits, terms: terms.map((x) => x.t) }
}
let texts: WeakMap<Index, string[]> | undefined

self.onmessage = async (e: MessageEvent<{ n: number; ver: string; q: string; lo: number; hi: number }>) => {
  const { n, ver, q, lo, hi } = e.data
  try {
    let p = ready.get(ver)
    if (!p) { ready.clear(); ready.set(ver, (p = load(ver))) }
    const ix = await p
    self.postMessage({ n, ...search(ix, q, lo, hi) })
  } catch { ready.delete(ver); self.postMessage({ n, error: 1 }) }
}
